import { useEffect, useState } from 'react';

import { useLocation, useNavigate, useParams } from 'react-router-dom';

import { useCompanyNameFallback } from '@domains/dashboard/profile/hooks/useCompanyNameFallback';
import { useAppDispatch, useAppSelector } from '@src/hooks/store';
import { paths } from '@src/routes/paths';

import {
    VendorServiceDocument,
    getGovernmentServiceApplicationApi,
    getGovtServicesListApi,
    getPeopleApi,
    getVendorBusinessDetailApi,
    getVendorServiceDocumentsApi,
} from '../apis';
import { mapApiItem } from './useGovtServicesListApi';
import { setSelectedService } from '../slices';
import { Service, TanFormValues } from '../types';
import { EMPTY_TAN_VALUES, STEP_TITLES } from '../utils/tanForm';

export interface TanBusinessContext {
    businessName: string;
    entityType: string;
    address: string;
}

export default function useTanApplicationData() {
    const { serviceId } = useParams<{ serviceId: string }>();
    const navigate = useNavigate();
    const location = useLocation();

    const navState = location.state as { applicationRowId?: number; fallbackService?: Service } | null;
    const navApplicationRowId = navState?.applicationRowId ?? null;
    const fallbackService = navState?.fallbackService ?? null;

    const dispatch = useAppDispatch();
    const { role, id: userId } = useAppSelector((state) => state.reducer.auth);
    const reduxService = useAppSelector((state) => state.reducer.governmentServices.selectedService);
    const servicesList = useAppSelector((state) => state.reducer.governmentServices.servicesList);
    const serviceIdNum = Number(serviceId);
    const selectedService = reduxService?.id === serviceIdNum ? reduxService : null;

    const { name: companyName } = useCompanyNameFallback();

    const [isFetchingService, setIsFetchingService] = useState(false);
    const [currentStep, setCurrentStep] = useState(0);
    const [hasCheckedDraft, setHasCheckedDraft] = useState(false);
    const [applicationRowId, setApplicationRowId] = useState<number | null>(null);
    const [engagementId, setEngagementId] = useState<string | null>(null);
    const [vendorGid, setVendorGid] = useState<string | null>(null);
    const [vendorApplicationId, setVendorApplicationId] = useState<string | null>(null);
    const [initialValues, setInitialValues] = useState<TanFormValues>(EMPTY_TAN_VALUES);
    const [apiPeople, setApiPeople] = useState<{ label: string; value: string; peopleId: string }[]>([]);
    const [isLoadingPeople, setIsLoadingPeople] = useState(false);
    const [businessContext, setBusinessContext] = useState<TanBusinessContext>({
        businessName: '',
        entityType: '',
        address: '',
    });

    const [vendorDocuments, setVendorDocuments] = useState<VendorServiceDocument[]>([]);
    const [isLoadingVendorDocuments, setIsLoadingVendorDocuments] = useState(false);

    useEffect(() => {
        if (currentStep !== 1 || selectedService?.serviceId == null) return;
        setIsLoadingVendorDocuments(true);
        getVendorServiceDocumentsApi(userId, role, selectedService.serviceId).then((rows) => {
            setVendorDocuments(rows);
            setIsLoadingVendorDocuments(false);
        });
    }, [currentStep, selectedService?.serviceId, userId, role]);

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
            if (match) dispatch(setSelectedService(match));
            else if (fallbackService) dispatch(setSelectedService(fallbackService));
            else setHasCheckedDraft(true); // no service — unblock skeleton so TanRegistrationForm can handle the null case
        }).finally(() => {
            setIsFetchingService(false);
        });
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [serviceIdNum, selectedService]);

    useEffect(() => {
        if (!selectedService?.accessKey) return;
        setIsLoadingPeople(true);
        getGovernmentServiceApplicationApi(userId, role, selectedService.accessKey, navApplicationRowId).then(async (draft) => {
            // No draft or no gid means the lead hasn't been created yet (service detail
            // page wasn't completed). Redirect back so the user goes through the proper flow.
            if (!draft?.gid) {
                navigate(`${paths.dashboard.governmentServices}/${paths.governmentServices.service}/${serviceId}`);
                return;
            }

            setApplicationRowId(draft.id ?? null);
            setEngagementId(draft.engagementId ?? null);

            const savedForm = (draft.formData?.tanForm as unknown as Partial<TanFormValues> | undefined) ?? null;
            if (savedForm) {
                setInitialValues((prev) => ({ ...prev, ...savedForm }));
            }

            const savedContext = (draft.formData?.businessContext as unknown as Partial<TanBusinessContext> | undefined) ?? null;
            const savedProfile = (draft.formData?.profile as unknown as Record<string, string> | undefined) ?? null;
            const resolvedEntityType = savedContext?.entityType || savedProfile?.entityType || '';
            console.log('[TAN] entityType from draft —', { fromContext: savedContext?.entityType, fromProfile: savedProfile?.entityType, resolved: resolvedEntityType });
            setBusinessContext((prev) => ({
                ...prev,
                ...(savedContext ?? {}),
                // entityType is stored under formData.profile by ServiceDetail — use it as fallback
                entityType: resolvedEntityType || prev.entityType,
                businessName: savedContext?.businessName || savedProfile?.legalBusinessName || prev.businessName,
            }));

            const rawStep = draft.formData?.currentStep;
            const savedStep = typeof rawStep === 'number' ? rawStep : undefined;
            if (typeof savedStep === 'number') {
                setCurrentStep(Math.min(Math.max(savedStep, 0), STEP_TITLES.length - 1));
            } else if (savedForm) {
                setCurrentStep(STEP_TITLES.length - 1);
            }

            setVendorGid(draft.gid);
            setVendorApplicationId(draft.applicationNumber ?? null);

            if (draft.applicationNumber) {
                const vendorDetail = await getVendorBusinessDetailApi(userId, role, draft.applicationNumber);
                const biz = vendorDetail?.business;
                if (biz) {
                    console.log('[TAN] entityType from IndiaFilings biz.constitution —', biz.constitution);
                    const addressParts = [
                        biz.address_line1,
                        biz.address_line2,
                        biz.city,
                        biz.district,
                        biz.state,
                        biz.pincode ? String(biz.pincode) : '',
                    ].filter(Boolean);
                    setBusinessContext((prev) => ({
                        ...prev,
                        ...(biz.business_name ? { businessName: biz.business_name } : {}),
                        ...(biz.constitution ? { entityType: biz.constitution } : {}),
                        ...(addressParts.length ? { address: addressParts.join(', ') } : {}),
                    }));
                }
            }

            const people = await getPeopleApi(userId, role, draft.gid);
            if (people.length) setApiPeople(people);
        }).finally(() => {
            setHasCheckedDraft(true);
            setIsLoadingPeople(false);
        });
    }, [selectedService?.accessKey, userId, role, navApplicationRowId, navigate, serviceId]);

    // Prefill businessName from profile once companyName resolves
    useEffect(() => {
        if (!companyName || businessContext.businessName) return;
        setBusinessContext((prev) => ({ ...prev, businessName: companyName }));
    }, [companyName, businessContext.businessName]);

    const goBack = () => {
        navigate(`${paths.dashboard.governmentServices}/${paths.governmentServices.service}/${serviceId}`);
    };

    return {
        userId,
        role,
        selectedService,
        isFetchingService,
        hasCheckedDraft,
        currentStep,
        setCurrentStep,
        applicationRowId,
        engagementId,
        vendorGid,
        vendorApplicationId,
        initialValues,
        businessContext,
        apiPeople,
        isLoadingPeople,
        vendorDocuments,
        isLoadingVendorDocuments,
        goBack,
        navigate,
    };
}
