import { useEffect, useState } from 'react';

import { useLocation, useNavigate, useParams } from 'react-router-dom';

import { useAppDispatch, useAppSelector } from '@src/hooks/store';

import useDscPaidVariant from './useDscPaidVariant';
import { mapApiItem } from './useGovtServicesListApi';
import useVendorDirectors from './useVendorDirectors';
import { VendorBusinessDetail, getGovernmentServiceApplicationApi, getGovtServicesListApi, getVendorBusinessDetailApi } from '../apis';
import { getDscCountriesApi } from '../apis/dsc';
import { setSelectedService } from '../slices';
import { Service } from '../types';
import { UploadedServiceDocument } from '../types/peopleKyc';
import { DSC_STEP_TITLES } from '../utils/dscForm';

type DscFormKey = 'dscIndividualForm' | 'dscCompanyForm';

// What both DSC forms load before rendering: the service (rehydrated on a direct link), the saved
// draft, the linked business with its people from IndiaFilings (doc §4.1 / §6), and countries.
type DscFormValues = { certificateAuthority: string };

export default function useDscApplicationData<T extends DscFormValues>(formKey: DscFormKey, emptyValues: T) {
    const { serviceId } = useParams<{ serviceId: string }>();
    const navigate = useNavigate();
    const location = useLocation();
    const navState = location.state as { applicationRowId?: number; fallbackService?: Service } | null;
    const navApplicationRowId = navState?.applicationRowId ?? null;
    const dispatch = useAppDispatch();
    const { role, id: userId } = useAppSelector((state) => state.reducer.auth);
    const reduxService = useAppSelector((state) => state.reducer.governmentServices.selectedService);
    const servicesList = useAppSelector((state) => state.reducer.governmentServices.servicesList);
    const serviceIdNum = Number(serviceId);
    const selectedService = reduxService?.id === serviceIdNum ? reduxService : null;
    // True until the service is known, so the page's "no service → explore" guard can't fire early.
    const [isFetchingService, setIsFetchingService] = useState(!selectedService);

    const [applicationRowId, setApplicationRowId] = useState<number | null>(null);
    const [gid, setGid] = useState<string | null>(null);
    const [engagementId, setEngagementId] = useState<string | null>(null);
    const [isFiled, setIsFiled] = useState(false);
    const [hasCheckedDraft, setHasCheckedDraft] = useState(false);
    const [currentStep, setCurrentStep] = useState(0);
    const [initialValues, setInitialValues] = useState<T>(emptyValues);
    const [profilePan, setProfilePan] = useState('');
    const [vendorApplicationId, setVendorApplicationId] = useState<string | null>(null);
    const [business, setBusiness] = useState<VendorBusinessDetail | null>(null);
    const [uploadedDocuments, setUploadedDocuments] = useState<Record<string, UploadedServiceDocument>>({});
    const [countryOptions, setCountryOptions] = useState<{ label: string; value: string }[]>([]);
    const [paidCatalogId, setPaidCatalogId] = useState<string | null>(null);
    const people = useVendorDirectors(userId, role);
    const variant = useDscPaidVariant(userId, role, selectedService?.serviceId, paidCatalogId);

    useEffect(() => {
        if (variant.certificateAuthority) {
            setInitialValues((prev) => ({ ...prev, certificateAuthority: variant.certificateAuthority }));
        }
    }, [variant.certificateAuthority]);

    useEffect(() => {
        getDscCountriesApi(userId, role).then(setCountryOptions);
    }, [userId, role]);

    useEffect(() => {
        if (selectedService) {
            setIsFetchingService(false);
            return;
        }
        const cached = servicesList.find((s) => s.id === serviceIdNum);
        if (cached) {
            dispatch(setSelectedService(cached));
            setIsFetchingService(false);
            return;
        }
        setIsFetchingService(true);
        getGovtServicesListApi(userId, role).then((rawData) => {
            const match = rawData.map(mapApiItem).find((s) => s.id === serviceIdNum);
            if (match) dispatch(setSelectedService(match));
            else if (navState?.fallbackService) dispatch(setSelectedService(navState.fallbackService));
            setIsFetchingService(false);
        });
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [serviceIdNum, selectedService]);

    useEffect(() => {
        if (!selectedService?.accessKey) return;
        getGovernmentServiceApplicationApi(userId, role, selectedService.accessKey, navApplicationRowId).then((draft) => {
            setApplicationRowId(draft?.id ?? null);
            setGid(draft?.gid ?? null);
            setEngagementId(draft?.engagementId ?? null);
            // Payment/checkout leaves the row SUBMITTED; only COMPLETED means it was filed.
            setIsFiled(draft?.status === 'COMPLETED');
            const formData = (draft?.formData ?? {}) as Record<string, unknown>;
            const savedForm = formData[formKey] as Partial<T> | undefined;
            setInitialValues((prev) => ({ ...prev, ...savedForm }));
            const profile = formData.profile as { pan?: string } | undefined;
            setProfilePan((profile?.pan ?? '').toUpperCase());
            const vendor = formData.vendor as { applicationId?: string | number } | undefined;
            setVendorApplicationId(vendor?.applicationId != null ? String(vendor.applicationId) : draft?.applicationNumber ?? null);
            const savedDocuments = (formData.vendorServiceDocuments ?? formData.objectionDocuments) as
                | Record<string, UploadedServiceDocument>
                | undefined;
            if (savedDocuments) setUploadedDocuments(savedDocuments);
            // The checkout stores the variant actually paid for; older rows only have their own.
            const checkout = formData.vendorCheckout as { vendorCatalogId?: string } | undefined;
            setPaidCatalogId(checkout?.vendorCatalogId ?? selectedService.accessKey);
            if (typeof formData.currentStep === 'number') {
                setCurrentStep(Math.min(Math.max(formData.currentStep, 0), DSC_STEP_TITLES.length - 1));
            }
            setHasCheckedDraft(true);
        });
    }, [selectedService?.accessKey, userId, role, navApplicationRowId, formKey]);

    // One call returns the business record and its people; the people feed the shared picker hook.
    const reloadBusiness = async () => {
        if (!vendorApplicationId) return;
        const detail = await getVendorBusinessDetailApi(userId, role, vendorApplicationId);
        setBusiness(detail?.business ?? null);
        people.setDirectors(detail?.directors ?? []);
    };

    useEffect(() => {
        reloadBusiness();
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [vendorApplicationId]);

    return {
        userId,
        role,
        navigate,
        selectedService,
        isFetchingService,
        applicationRowId,
        gid,
        engagementId,
        isFiled,
        markFiled: () => setIsFiled(true),
        hasCheckedDraft,
        currentStep,
        setCurrentStep,
        initialValues,
        profilePan,
        vendorApplicationId,
        business,
        reloadBusiness,
        people,
        uploadedDocuments,
        setUploadedDocuments,
        countryOptions,
        identityPath: variant.identityPath,
        engagementServiceId: variant.engagementServiceId,
        isLoadingVariant: variant.isLoadingVariant,
    };
}

export type DscApplicationData<T extends DscFormValues> = ReturnType<typeof useDscApplicationData<T>>;
