import { useCallback, useEffect, useState } from 'react';

import { useLocation, useNavigate, useParams } from 'react-router-dom';

import { useAppDispatch, useAppSelector } from '@src/hooks/store';

import { VendorDirector, getGovernmentServiceApplicationApi, getGovtServicesListApi } from '../apis';
import { mapApiItem } from './useGovtServicesListApi';
import useVendorDirectors from './useVendorDirectors';
import { getUdyamBusinessApi } from '../apis/udyam';
import { setSelectedService } from '../slices';
import { UdyamValues } from '../types';
import {
    EMPTY_UDYAM_VALUES,
    UDYAM_STEP_TITLES,
    nicCodesFromDraft,
    sanitiseAadhaarNumber,
    toOrganisationType,
} from '../utils/udyamForm';
import { relationshipOptionsForEntityType } from '../utils/vendorDirector';

// The authorised-person picker's state, from the shared director flow every service uses.
export interface UdyamDirectorKit {
    directors: VendorDirector[];
    isLoading: boolean;
    isSaving: boolean;
    // False when the application has no vendor gid / business yet — adding is impossible then.
    canAdd: boolean;
    relationshipOptions: { label: string; value: string }[];
    // null = the request failed (already toasted); peopleId null = added, but no id came back.
    save: (director: VendorDirector) => Promise<{ peopleId: string | null } | null>;
}

// Everything UdyamRegistrationForm needs before it can render: the catalog service (rehydrated
// on a direct link, as the other filing forms do), the saved draft and its step, and the
// state list.
//
// Doc §4.1 wants company name and the bank record loaded from the business profile. The
// application's own profile block already holds the company name from the pre-payment step, so
// that is the seed. The bank record has no source at all today — View Business carries no bank
// fields — so those three preview lines stay empty until the vendor exposes them.
export default function useUdyamApplicationData() {
    const { serviceId } = useParams<{ serviceId: string }>();
    const navigate = useNavigate();
    const location = useLocation();
    const navApplicationRowId = (location.state as { applicationRowId?: number } | null)?.applicationRowId ?? null;
    const dispatch = useAppDispatch();
    const { role, id: userId } = useAppSelector((state) => state.reducer.auth);
    const reduxService = useAppSelector((state) => state.reducer.governmentServices.selectedService);
    const servicesList = useAppSelector((state) => state.reducer.governmentServices.servicesList);
    const serviceIdNum = Number(serviceId);
    const selectedService = reduxService?.id === serviceIdNum ? reduxService : null;

    const [isFetchingService, setIsFetchingService] = useState(false);
    const [applicationRowId, setApplicationRowId] = useState<number | null>(null);
    const [engagementId, setEngagementId] = useState<string | null>(null);
    const [hasCheckedDraft, setHasCheckedDraft] = useState(false);
    const [isLocked, setIsLocked] = useState(false);
    const [currentStep, setCurrentStep] = useState(0);
    const { directors, isLoadingDirectors, isSavingDirector, addDirector, setDirectors } = useVendorDirectors(userId, role);
    const [isLoadingBusiness, setIsLoadingBusiness] = useState(false);
    const [vendorGid, setVendorGid] = useState<string | null>(null);
    // The pre-payment vendor entity type — what the shared relationship list is keyed on.
    const [entityType, setEntityType] = useState('');
    // False until View Business reports a bank account — the form then asks for the bank lines.
    const [hasVendorBank, setHasVendorBank] = useState(false);
    const [vendorApplicationId, setVendorApplicationId] = useState<number | null>(null);
    const [initialValues, setInitialValues] = useState<UdyamValues>(EMPTY_UDYAM_VALUES);

    // Mirrors useObjectionApplicationData's own copy of this effect.
    useEffect(() => {
        if (selectedService) return;

        const cached = servicesList.find((s) => s.id === serviceIdNum);
        if (cached) {
            dispatch(setSelectedService(cached));
            return;
        }

        setIsFetchingService(true);
        getGovtServicesListApi(userId, role).then((rawData) => {
            const match = rawData.map(mapApiItem).find((s) => s.id === serviceIdNum);
            if (match) {
                dispatch(setSelectedService(match));
            }
            setIsFetchingService(false);
        });
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [serviceIdNum, selectedService]);

    useEffect(() => {
        if (!selectedService?.accessKey) return;
        getGovernmentServiceApplicationApi(userId, role, selectedService.accessKey, navApplicationRowId).then((draft) => {
            setApplicationRowId(draft?.id ?? null);
            setEngagementId(draft?.engagementId ?? null);
            setIsLocked(draft?.status === 'COMPLETED');

            const savedForm = draft?.formData?.udyamForm as Partial<UdyamValues> | undefined;
            const profile = draft?.formData?.profile as Record<string, string> | undefined;

            setInitialValues((prev) => ({
                ...prev,
                ...savedForm,
                companyName: savedForm?.companyName || profile?.legalBusinessName || prev.companyName,
                mobile: savedForm?.mobile || profile?.phoneNumber || prev.mobile,
                email: savedForm?.email || profile?.email || prev.email,
                organisationType:
                    toOrganisationType(savedForm?.organisationType) || toOrganisationType(profile?.entityType),
                pan: savedForm?.pan || profile?.pan || prev.pan,
                nicCodes: nicCodesFromDraft(savedForm),
                gender: savedForm?.gender === 'Other' ? 'Transgender' : savedForm?.gender || prev.gender,
            }));

            const savedStep = draft?.formData?.udyamCurrentStep as number | undefined;
            if (typeof savedStep === 'number') {
                setCurrentStep(Math.min(Math.max(savedStep, 0), UDYAM_STEP_TITLES.length - 1));
            }

            const vendor = draft?.formData?.vendor as { applicationId?: number; gid?: string } | undefined;
            setVendorApplicationId(vendor?.applicationId ?? null);
            setVendorGid(draft?.gid || vendor?.gid || null);
            setEntityType(profile?.entityType ?? '');
            setHasCheckedDraft(true);
        });
    }, [selectedService?.accessKey, userId, role, navApplicationRowId]);

    // Doc §4.1-4.2. Seeds the shared director list from this same call rather than a second fetch,
    // as GST Cancellation does; the shared hook refetches on its own after an add.
    const loadBusiness = useCallback(async () => {
        if (!vendorApplicationId) return;
        setIsLoadingBusiness(true);
        const { people, businessAadhaar, bank } = await getUdyamBusinessApi(userId, role, vendorApplicationId);
        setDirectors(people);
        setHasVendorBank(bank.hasVendorBank);
        setIsLoadingBusiness(false);
        setInitialValues((prev) => ({
            ...prev,
            // Preview Aadhaar falls back to the business's own when the picked person carries none.
            aadhaarNumber: prev.aadhaarNumber || sanitiseAadhaarNumber(businessAadhaar),
            // Vendor bank lines win over anything typed here; today it supplies none.
            bank: {
                accountName: bank.accountName || prev.bank.accountName,
                accountType: bank.accountType || prev.bank.accountType,
                bankName: bank.bankName || prev.bank.bankName,
                bankAccountNumber: bank.bankAccountNumber || prev.bank.bankAccountNumber,
                ifscCode: bank.ifscCode || prev.bank.ifscCode,
            },
        }));
    }, [vendorApplicationId, userId, role, setDirectors]);

    useEffect(() => {
        loadBusiness();
    }, [loadBusiness]);

    const directorKit: UdyamDirectorKit = {
        directors,
        isLoading: isLoadingBusiness || isLoadingDirectors,
        isSaving: isSavingDirector,
        canAdd: Boolean(vendorGid && vendorApplicationId),
        relationshipOptions: relationshipOptionsForEntityType(entityType),
        save: async (director) => {
            if (!vendorGid || !vendorApplicationId) return null;
            return addDirector(director, vendorGid, vendorApplicationId);
        },
    };

    return {
        userId,
        role,
        navigate,
        selectedService,
        isFetchingService,
        applicationRowId,
        engagementId,
        vendorApplicationId,
        hasCheckedDraft,
        isLocked,
        currentStep,
        setCurrentStep,
        directorKit,
        hasVendorBank,
        initialValues,
    };
}
