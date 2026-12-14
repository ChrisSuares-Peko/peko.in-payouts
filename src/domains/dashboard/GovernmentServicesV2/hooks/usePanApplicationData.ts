import { useEffect, useState } from 'react';

import { useLocation, useNavigate, useParams } from 'react-router-dom';

import { useAppDispatch, useAppSelector } from '@src/hooks/store';

import { mapApiItem } from './useGovtServicesListApi';
import useVendorDirectors from './useVendorDirectors';
import {
    VendorServiceDocument,
    getGovernmentServiceApplicationApi,
    getGovtServicesListApi,
    getVendorBusinessDetailApi,
    getVendorServiceDocumentsApi,
} from '../apis';
import { setSelectedService } from '../slices';
import { PanApplicantDetailsValues, Service } from '../types';
import { EMPTY_PAN_VALUES, PAN_STEP_TITLES, composePanBusinessAddress } from '../utils/panForm';

export default function usePanApplicationData() {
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

    const [applicationRowId, setApplicationRowId] = useState<number | null>(null);
    const [applicationNumber, setApplicationNumber] = useState<string | null>(null);
    const [gid, setGid] = useState<string | null>(null);
    const [engagementId, setEngagementId] = useState<string | null>(null);
    const [hasCheckedDraft, setHasCheckedDraft] = useState(false);
    const [currentStep, setCurrentStep] = useState(0);
    const [initialValues, setInitialValues] = useState<PanApplicantDetailsValues>(EMPTY_PAN_VALUES);
    const [draftFormValues, setDraftFormValues] = useState<Partial<PanApplicantDetailsValues> | null>(null);
    const [businessName, setBusinessName] = useState('');
    const [entityType, setEntityType] = useState('');
    const [businessAddress, setBusinessAddress] = useState('');
    const [vendorDocuments, setVendorDocuments] = useState<VendorServiceDocument[]>([]);
    const [isLoadingVendorDocuments, setIsLoadingVendorDocuments] = useState(false);
    const [isLoadingDirectors, setIsLoadingDirectors] = useState(false);
    const { directors, isSavingDirector, addDirector, setDirectors } = useVendorDirectors(userId, role);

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
            setGid(draft?.gid ?? null);
            setEngagementId(draft?.engagementId ?? null);
            const savedForm = draft?.formData?.panForm as Partial<PanApplicantDetailsValues> | undefined;
            setDraftFormValues(savedForm ?? null);
            if (savedForm) setInitialValues((prev) => ({ ...prev, ...savedForm }));
            const savedStep = draft?.formData?.currentStep as unknown as number | undefined;
            if (typeof savedStep === 'number') {
                setCurrentStep(Math.min(Math.max(savedStep, 0), PAN_STEP_TITLES.length - 1));
            } else if (savedForm) {
                setCurrentStep(PAN_STEP_TITLES.length - 1);
            }
            setHasCheckedDraft(true);
        });
    }, [selectedService?.accessKey, userId, role, navApplicationRowId]);

    useEffect(() => {
        if (!hasCheckedDraft || !applicationNumber) return;
        setIsLoadingDirectors(true);
        getVendorBusinessDetailApi(userId, role, applicationNumber).then((result) => {
            setDirectors(result?.directors ?? []);
            setIsLoadingDirectors(false);
            const detail = result?.business;
            if (!detail) return;
            setEntityType(detail.constitution || '');
            setBusinessName(detail.business_name || detail.trade_name || '');
            setBusinessAddress(composePanBusinessAddress(detail));
            setInitialValues((prev) => ({
                ...prev,
                ...(draftFormValues || {}),
            }));
        });
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [hasCheckedDraft, applicationNumber, userId, role]);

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
        applicationNumber,
        engagementId,
        hasCheckedDraft,
        currentStep,
        setCurrentStep,
        initialValues,
        businessName,
        entityType,
        businessAddress,
        vendorDocuments,
        isLoadingVendorDocuments,
        directors,
        isLoadingDirectors,
        isSavingDirector,
        addDirector,
        gid,
    };
}
