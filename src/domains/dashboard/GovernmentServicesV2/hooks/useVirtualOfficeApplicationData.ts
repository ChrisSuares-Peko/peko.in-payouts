import { useEffect, useState } from 'react';

import { useLocation, useNavigate, useParams } from 'react-router-dom';

import { useAppDispatch, useAppSelector } from '@src/hooks/store';

import { mapApiItem } from './useGovtServicesListApi';
import useVendorDirectors from './useVendorDirectors';
import useVirtualOfficePaidPlan from './useVirtualOfficePaidPlan';
import {
    VendorBusiness,
    VendorServiceDocument,
    getGovernmentServiceApplicationApi,
    getGovtServicesListApi,
    getVendorBusinessesApi,
    getVendorServiceDocumentsApi,
} from '../apis';
import { setSelectedService } from '../slices';
import { Service } from '../types';
import { UploadedServiceDocument } from '../types/peopleKyc';
import { VirtualOfficeFormValues } from '../types/virtualOffice';
import { EMPTY_VIRTUAL_OFFICE_VALUES, VIRTUAL_OFFICE_STEP_TITLES } from '../utils/virtualOfficeForm';

// Same resume flow as the other filings: the row was created by ServiceDetail before
// checkout, so this only resumes it. One form screen, so documents load straight away.
export default function useVirtualOfficeApplicationData() {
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
    // True until the service is known, so the page's "no service → explore" guard can't fire early.
    const [isFetchingService, setIsFetchingService] = useState(!selectedService);

    const [applicationRowId, setApplicationRowId] = useState<number | null>(null);
    const [gid, setGid] = useState<string | null>(null);
    const [engagementId, setEngagementId] = useState<string | null>(null);
    const [isFiled, setIsFiled] = useState(false);
    const [hasCheckedDraft, setHasCheckedDraft] = useState(false);
    const [currentStep, setCurrentStep] = useState(0);
    const [initialValues, setInitialValues] = useState<VirtualOfficeFormValues>(EMPTY_VIRTUAL_OFFICE_VALUES);
    const [paidCatalogId, setPaidCatalogId] = useState<string | null>(null);
    const plan = useVirtualOfficePaidPlan(userId, role, selectedService?.serviceId, paidCatalogId);

    const [businesses, setBusinesses] = useState<VendorBusiness[]>([]);
    const [isLoadingBusinesses, setIsLoadingBusinesses] = useState(true);
    const [businessName, setBusinessName] = useState('');

    const { directors, isLoadingDirectors, isSavingDirector, loadDirectors, addDirector } = useVendorDirectors(userId, role);

    const [vendorDocuments, setVendorDocuments] = useState<VendorServiceDocument[]>([]);
    const [isLoadingDocuments, setIsLoadingDocuments] = useState(false);
    const [uploadedDocuments, setUploadedDocuments] = useState<Record<string, UploadedServiceDocument>>({});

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
            setGid(draft?.gid ?? null);
            setEngagementId(draft?.engagementId ?? null);
            // Payment/checkout leaves the row SUBMITTED; only COMPLETED means the SmartForm was filed.
            setIsFiled(draft?.status === 'COMPLETED');
            const formData = (draft?.formData ?? {}) as Record<string, unknown>;
            const savedForm = formData.virtualOfficeForm as Partial<VirtualOfficeFormValues> | undefined;
            if (savedForm) setInitialValues((prev) => ({ ...prev, ...savedForm }));
            const savedDocuments = (formData.vendorServiceDocuments ?? formData.objectionDocuments) as
                | Record<string, UploadedServiceDocument>
                | undefined;
            if (savedDocuments) setUploadedDocuments(savedDocuments);
            const checkout = formData.vendorCheckout as { vendorCatalogId?: string } | undefined;
            setPaidCatalogId(checkout?.vendorCatalogId ?? selectedService.accessKey);
            const savedStep = formData.currentStep;
            if (typeof savedStep === 'number') {
                setCurrentStep(Math.min(Math.max(savedStep, 0), VIRTUAL_OFFICE_STEP_TITLES.length - 1));
            }
            setHasCheckedDraft(true);
        });
    }, [selectedService?.accessKey, userId, role, navApplicationRowId]);

    useEffect(() => {
        if (!hasCheckedDraft) return;
        setIsLoadingBusinesses(true);
        getVendorBusinessesApi(userId, role, gid).then((rows) => {
            setBusinesses(rows);
            const picked =
                rows.find((b) => String(b.application_id) === initialValues.businessApplicationId) ??
                (!initialValues.businessApplicationId && rows.length === 1 ? rows[0] : undefined);
            if (picked) {
                setBusinessName(picked.business_name);
                loadDirectors(picked.application_id);
                if (!initialValues.businessApplicationId) {
                    setInitialValues((prev) => ({
                        ...prev,
                        businessApplicationId: String(picked.application_id),
                        entityType: picked.constitution ?? '',
                    }));
                }
            }
            setIsLoadingBusinesses(false);
        });
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [hasCheckedDraft, gid, userId, role]);

    // A saved draft may hold a state picked before it was tied to the plan; the plan wins.
    useEffect(() => {
        if (plan.planState) setInitialValues((prev) => ({ ...prev, virtualOfficeState: plan.planState }));
    }, [plan.planState]);

    const documentServiceId = plan.engagementServiceId ?? selectedService?.serviceId;

    useEffect(() => {
        if (documentServiceId == null || plan.isLoadingPlan) return;
        setIsLoadingDocuments(true);
        getVendorServiceDocumentsApi(userId, role, documentServiceId).then((rows) => {
            setVendorDocuments(rows);
            setIsLoadingDocuments(false);
        });
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [documentServiceId, plan.isLoadingPlan]);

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
        hasCheckedDraft,
        currentStep,
        setCurrentStep,
        initialValues,
        businesses,
        isLoadingBusinesses,
        businessName,
        setBusinessName,
        directors,
        isLoadingDirectors,
        isSavingDirector,
        loadDirectors,
        addDirector,
        vendorDocuments,
        isLoadingDocuments,
        uploadedDocuments,
        setUploadedDocuments,
        planState: plan.planState,
        isLoadingPlan: plan.isLoadingPlan,
    };
}

export type VirtualOfficeApplicationData = ReturnType<typeof useVirtualOfficeApplicationData>;
