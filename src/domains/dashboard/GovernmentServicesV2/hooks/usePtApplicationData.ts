import { useEffect, useState } from 'react';

import { useLocation, useNavigate, useParams } from 'react-router-dom';

import { useAppDispatch, useAppSelector } from '@src/hooks/store';

import {
    VendorBusinessDetail,
    VendorServiceDocument,
    getGovernmentServiceApplicationApi,
    getGovtServicesListApi,
    getVendorBusinessDetailApi,
    getVendorServiceDocumentsApi,
} from '../apis';
import { mapApiItem } from './useGovtServicesListApi';
import useVendorDirectors from './useVendorDirectors';
import { setSelectedService } from '../slices';
import { PtApplicationValues, Service } from '../types';
import { EMPTY_PT_VALUES, PT_STEP_TITLES, isPtChennaiDistrict } from '../utils/ptForm';

// Resolves everything PtRegistrationForm needs before it can render — same shape
// useCancellationApplicationData.ts uses: the business this application is for was already chosen
// pre-payment (its application_id saved under formData.vendor.applicationId, same field GST
// Registration/Trademark/Cancellation/Amendment all write at Continue time), so there's no
// "pick from this gid's businesses" dropdown to build here either (Professional-Tax-
// Registration.pdf §1 — "The business is already linked when the form opens").
export default function usePtApplicationData() {
    const { serviceId } = useParams<{ serviceId: string }>();
    const navigate = useNavigate();
    const location = useLocation();
    const navState = location.state as { applicationRowId?: number; fallbackService?: Service } | null;
    const navApplicationRowId = navState?.applicationRowId ?? null;
    const fallbackService = navState?.fallbackService ?? null;
    const dispatch = useAppDispatch();
    const { role, id: userId } = useAppSelector(state => state.reducer.auth);
    const reduxService = useAppSelector(state => state.reducer.governmentServices.selectedService);
    const servicesList = useAppSelector(state => state.reducer.governmentServices.servicesList);
    const serviceIdNum = Number(serviceId);
    const selectedService = reduxService?.id === serviceIdNum ? reduxService : null;
    const [isFetchingService, setIsFetchingService] = useState(false);

    const [engagementId, setEngagementId] = useState<string | null>(null);
    const [applicationRowId, setApplicationRowId] = useState<number | null>(null);
    const [hasCheckedDraft, setHasCheckedDraft] = useState(false);
    const [currentStep, setCurrentStep] = useState(0);
    const [initialValues, setInitialValues] = useState<PtApplicationValues>(EMPTY_PT_VALUES);
    const [vendorBusiness, setVendorBusiness] = useState<VendorBusinessDetail | null>(null);
    const [isFetchingBusiness, setIsFetchingBusiness] = useState(false);
    const { directors, isSavingDirector, addDirector, setDirectors } = useVendorDirectors(
        userId,
        role
    );

    // §10 — Document tab's full vendor-configured checklist (every type, not narrowed) — same
    // getVendorServiceDocumentsApi call ESI/PF's own hooks already fetch with.
    const [vendorDocuments, setVendorDocuments] = useState<VendorServiceDocument[]>([]);
    const [isLoadingVendorDocuments, setIsLoadingVendorDocuments] = useState(false);

    useEffect(() => {
        if (selectedService?.serviceId == null) return;
        setIsLoadingVendorDocuments(true);
        getVendorServiceDocumentsApi(userId, role, selectedService.serviceId).then(rows => {
            setVendorDocuments(rows);
            setIsLoadingVendorDocuments(false);
        });
    }, [selectedService?.serviceId, userId, role]);

    // Rehydrates selectedService when arriving here directly — same copy as
    // useObjectionApplicationData/useCancellationApplicationData's own effect. fallbackService
   
    useEffect(() => {
        if (selectedService) return;

        if (fallbackService) {
            dispatch(setSelectedService(fallbackService));
            return;
        }

        const cached = servicesList.find(s => s.id === serviceIdNum);
        if (cached) {
            dispatch(setSelectedService(cached));
            return;
        }

        setIsFetchingService(true);
        getGovtServicesListApi(userId, role).then(rawData => {
            const match = rawData.map(mapApiItem).find(s => s.id === serviceIdNum);
            if (match) {
                dispatch(setSelectedService(match));
            }
            setIsFetchingService(false);
        });
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [serviceIdNum, selectedService]);

    useEffect(() => {
        if (!selectedService?.accessKey) return;
        getGovernmentServiceApplicationApi(
            userId,
            role,
            selectedService.accessKey,
            navApplicationRowId
        ).then(draft => {
            setEngagementId(draft?.engagementId ?? null);
            setApplicationRowId(draft?.id ?? null);
            const savedForm = draft?.formData?.ptForm as Partial<PtApplicationValues> | undefined;
            const vendorApplicationId = (
                draft?.formData?.vendor as { applicationId?: string | number } | undefined
            )?.applicationId;
            if (savedForm) {
                setInitialValues(prev => ({ ...prev, ...savedForm }));
            }
            const savedStep = draft?.formData?.currentStep as number | undefined;
            if (typeof savedStep === 'number') {
                setCurrentStep(Math.min(Math.max(savedStep, 0), PT_STEP_TITLES.length - 1));
            } else if (savedForm) {
                setCurrentStep(PT_STEP_TITLES.length - 1);
            }
            setHasCheckedDraft(true);

            if (vendorApplicationId) {
                setIsFetchingBusiness(true);
                getVendorBusinessDetailApi(userId, role, vendorApplicationId).then(result => {
                    setVendorBusiness(result?.business ?? null);
                    // Seeds useVendorDirectors from this same call's directors (the Promoters
                    // table, §1.3/§6 — "Load Promoters") — no separate fetch needed.
                    setDirectors(result?.directors ?? []);
                    setIsFetchingBusiness(false);
                });
            }
        });
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [selectedService?.accessKey, userId, role, navApplicationRowId]);

    const isChennai = isPtChennaiDistrict(vendorBusiness?.district);

    return {
        userId,
        role,
        navigate,
        selectedService,
        isFetchingService,
        engagementId,
        applicationRowId,
        hasCheckedDraft,
        currentStep,
        setCurrentStep,
        initialValues,
        vendorBusiness,
        isFetchingBusiness,
        isChennai,
        directors,
        isSavingDirector,
        addDirector,
        vendorDocuments,
        isLoadingVendorDocuments,
    };
}
