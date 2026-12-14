import { useEffect, useState } from 'react';

import { useLocation, useNavigate, useParams } from 'react-router-dom';

import { useCompanyNameFallback } from '@domains/dashboard/profile/hooks/useCompanyNameFallback';
import { useAppDispatch, useAppSelector } from '@src/hooks/store';

import { mapApiItem } from './useGovtServicesListApi';
import {
    VendorServiceDocument,
    getGovernmentServiceApplicationApi,
    getGovtServicesListApi,
    getVendorBusinessDetailApi,
    getVendorServiceDocumentsApi,
} from '../apis';
import { getPfBusinessActivitiesApi, PfBusinessActivity } from '../apis/pf';
import { setSelectedService } from '../slices';
import { PfApplicantDetailsValues, Service } from '../types';
import { EMPTY_PF_VALUES, PF_STEP_TITLES, usesPfActivityList } from '../utils/pfForm';

export default function usePfApplicationData() {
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
    const [isFetchingService, setIsFetchingService] = useState(false);

    const { name: businessName } = useCompanyNameFallback();

    const [applicationRowId, setApplicationRowId] = useState<number | null>(null);
    const [applicationNumber, setApplicationNumber] = useState<string | null>(null);
    const [engagementId, setEngagementId] = useState<string | null>(null);
    const [hasCheckedDraft, setHasCheckedDraft] = useState(false);
    const [currentStep, setCurrentStep] = useState(0);
    const [initialValues, setInitialValues] = useState<PfApplicantDetailsValues>(EMPTY_PF_VALUES);
    const [draftFormValues, setDraftFormValues] = useState<Partial<PfApplicantDetailsValues> | null>(null);
    const [entityType, setEntityType] = useState<string>('');
    const [businessActivityOptions, setBusinessActivityOptions] = useState<PfBusinessActivity[]>([]);
    const [isLoadingBusinessActivities, setIsLoadingBusinessActivities] = useState(false);
    const [vendorDocuments, setVendorDocuments] = useState<VendorServiceDocument[]>([]);
    const [isLoadingVendorDocuments, setIsLoadingVendorDocuments] = useState(false);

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
            } else if (fallbackService) {
                dispatch(setSelectedService(fallbackService));
            }
            setIsFetchingService(false);
        });
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [serviceIdNum, selectedService]);

    useEffect(() => {
        if (!selectedService?.accessKey) return;
        getGovernmentServiceApplicationApi(userId, role, selectedService.accessKey, navApplicationRowId).then((draft) => {
            setApplicationRowId(draft?.id ?? null);
            setApplicationNumber(draft?.applicationNumber ?? null);
            setEngagementId(draft?.engagementId ?? null);
            const savedForm = draft?.formData?.pfForm as Partial<PfApplicantDetailsValues> | undefined;
            setDraftFormValues(savedForm ?? null);
            if (savedForm) setInitialValues((prev) => ({ ...prev, ...savedForm }));
            const savedStep = draft?.formData?.currentStep as unknown as number | undefined;
            if (typeof savedStep === 'number') {
                setCurrentStep(Math.min(Math.max(savedStep, 0), PF_STEP_TITLES.length - 1));
            } else if (savedForm) {
                setCurrentStep(PF_STEP_TITLES.length - 1);
            }
            setHasCheckedDraft(true);
        });
    }, [selectedService?.accessKey, userId, role, navApplicationRowId]);

    useEffect(() => {
        if (!hasCheckedDraft || !applicationNumber) return;
        getVendorBusinessDetailApi(userId, role, applicationNumber).then((result) => {
            const detail = result?.business;
            if (!detail) return;
            setEntityType(detail.constitution || '');
            setInitialValues((prev) => ({
                ...prev,
                businessActivities: usesPfActivityList(detail.constitution) ? '' : (detail.activity || ''),
                natureOfBusiness: detail.description || '',
                ...(draftFormValues || {}),
            }));
        });
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [hasCheckedDraft, applicationNumber, userId, role]);

    useEffect(() => {
        if (!usesPfActivityList(entityType)) {
            setBusinessActivityOptions([]);
            return;
        }
        setIsLoadingBusinessActivities(true);
        getPfBusinessActivitiesApi(userId, role).then((activities) => {
            setBusinessActivityOptions(activities);
            setIsLoadingBusinessActivities(false);
        });
    }, [entityType, userId, role]);

    // Documents step — vendor's own Service Document checklist for this service_id, filtered down
    // to the entity type's mandatory subset by getPfRequiredDocuments (utils/pfForm.ts).
    useEffect(() => {
        if (selectedService?.serviceId == null) return;
        setIsLoadingVendorDocuments(true);
        getVendorServiceDocumentsApi(userId, role, selectedService.serviceId).then((rows) => {
            setVendorDocuments(rows);
            setIsLoadingVendorDocuments(false);
        });
    }, [selectedService?.serviceId, userId, role]);

    return {
        userId,
        role,
        navigate,
        selectedService,
        isFetchingService,
        applicationRowId,
        engagementId,
        hasCheckedDraft,
        currentStep,
        setCurrentStep,
        initialValues,
        businessName,
        entityType,
        businessActivityOptions,
        isLoadingBusinessActivities,
        vendorDocuments,
        isLoadingVendorDocuments,
    };
}
