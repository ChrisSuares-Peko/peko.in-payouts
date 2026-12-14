import { useEffect, useState } from 'react';

import { useLocation, useNavigate, useParams } from 'react-router-dom';

import { useAppDispatch, useAppSelector } from '@src/hooks/store';

import { mapApiItem } from './useGovtServicesListApi';
import useVendorDirectors from './useVendorDirectors';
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
import { StartupIndiaFormValues } from '../types/startupIndia';
import { EMPTY_STARTUP_INDIA_VALUES, STARTUP_INDIA_STEP_TITLES } from '../utils/startupIndiaForm';

export interface UploadedStartupIndiaDocument {
    fileUrl: string | null;
    fileName: string;
    docName: string | null;
}

// Same resume flow as useIecApplicationData: the row already exists (created by ServiceDetail's
// payment flow), so this only resumes it.
export default function useStartupIndiaApplicationData() {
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
    // A stale Redux service from a previous page must not leak into this one.
    const selectedService = reduxService?.id === serviceIdNum ? reduxService : null;
    // Starts true when the service isn't known yet, so the page's "no service → explore" guard
    // can't fire on the first render before the lookup below has run.
    const [isFetchingService, setIsFetchingService] = useState(!selectedService);

    const [applicationRowId, setApplicationRowId] = useState<number | null>(null);
    const [gid, setGid] = useState<string | null>(null);
    const [engagementId, setEngagementId] = useState<string | null>(null);
    const [isFiled, setIsFiled] = useState(false);
    const [hasCheckedDraft, setHasCheckedDraft] = useState(false);
    const [currentStep, setCurrentStep] = useState(0);
    // Form 2 drafts used on this application (capped in useStartupIndiaGenerate).
    const [savedDraftCount, setSavedDraftCount] = useState(0);
    const [initialValues, setInitialValues] = useState<StartupIndiaFormValues>(EMPTY_STARTUP_INDIA_VALUES);

    const [businesses, setBusinesses] = useState<VendorBusiness[]>([]);
    const [isLoadingBusinesses, setIsLoadingBusinesses] = useState(true);
    const [businessName, setBusinessName] = useState('');

    const { directors, isLoadingDirectors, isSavingDirector, loadDirectors, addDirector } = useVendorDirectors(userId, role);

    const [vendorDocuments, setVendorDocuments] = useState<VendorServiceDocument[]>([]);
    const [isLoadingDocuments, setIsLoadingDocuments] = useState(false);
    const [uploadedDocuments, setUploadedDocuments] = useState<Record<string, UploadedStartupIndiaDocument>>({});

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
            // Payment already moves the row to SUBMITTED; only COMPLETED means the SmartForm was filed.
            setIsFiled(draft?.status === 'COMPLETED');
            const formData = (draft?.formData ?? {}) as Record<string, unknown>;
            const savedForm = formData.startupIndiaForm as Partial<StartupIndiaFormValues> | undefined;
            if (savedForm) setInitialValues((prev) => ({ ...prev, ...savedForm }));
            // Upload key is objectionDocuments on pre-production; IEC renames it to vendorServiceDocuments.
            const savedDocuments = (formData.vendorServiceDocuments ?? formData.objectionDocuments) as
                | Record<string, UploadedStartupIndiaDocument>
                | undefined;
            if (savedDocuments) setUploadedDocuments(savedDocuments);
            if (typeof formData.startupIndiaDrafts === 'number') setSavedDraftCount(formData.startupIndiaDrafts);
            const savedStep = formData.currentStep;
            if (typeof savedStep === 'number') {
                setCurrentStep(Math.min(Math.max(savedStep, 0), STARTUP_INDIA_STEP_TITLES.length - 1));
            }
            setHasCheckedDraft(true);
        });
    }, [selectedService?.accessKey, userId, role, navApplicationRowId]);

    useEffect(() => {
        if (!hasCheckedDraft) return;
        setIsLoadingBusinesses(true);
        getVendorBusinessesApi(userId, role, gid).then((rows) => {
            setBusinesses(rows);
            // The business is normally already linked — pick it when there's only one.
            const picked =
                rows.find((b) => String(b.application_id) === initialValues.businessApplicationId) ??
                (!initialValues.businessApplicationId && rows.length === 1 ? rows[0] : undefined);
            if (picked) {
                setBusinessName(picked.business_name);
                loadDirectors(picked.application_id);
                // Entity type is re-read every load, so a draft saved with a blank one corrects itself.
                const entityType = picked.constitution || initialValues.entityType;
                if (!initialValues.businessApplicationId || entityType !== initialValues.entityType) {
                    setInitialValues((prev) => ({
                        ...prev,
                        businessApplicationId: String(picked.application_id),
                        entityType,
                    }));
                }
            }
            setIsLoadingBusinesses(false);
        });
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [hasCheckedDraft, gid, userId, role]);

    // Documents only matter once the user reaches Form 2.
    useEffect(() => {
        if (currentStep === 0 || selectedService?.serviceId == null) return;
        setIsLoadingDocuments(true);
        getVendorServiceDocumentsApi(userId, role, selectedService.serviceId).then((rows) => {
            setVendorDocuments(rows);
            setIsLoadingDocuments(false);
        });
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [currentStep, selectedService?.serviceId]);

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
        savedDraftCount,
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
    };
}

export type StartupIndiaApplicationData = ReturnType<typeof useStartupIndiaApplicationData>;
