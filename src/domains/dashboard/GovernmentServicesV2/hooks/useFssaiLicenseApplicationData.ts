import { useEffect, useState } from 'react';

import { useLocation, useNavigate, useParams } from 'react-router-dom';

import { useCompanyNameFallback } from '@domains/dashboard/profile/hooks/useCompanyNameFallback';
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
import {
    FssaiFoodProduct,
    FssaiKindOfBusinessRow,
    FssaiLocationOption,
    getFssaiDistrictsApi,
    getFssaiStatesApi,
    getFssaiSubdivisionsApi,
    getFssaiVillagesApi,
} from '../apis/fssai';
import {
    getFssaiLicenseKindOfBusinessApi,
    searchFssaiLicenseFoodProductsApi,
} from '../apis/fssaiLicense';
import { setSelectedService } from '../slices';
import { FssaiLicenseApplicantDetailsValues, Service } from '../types';
import { EMPTY_FSSAI_LICENSE_VALUES, FSSAI_LICENSE_STEP_TITLES, getFssaiLicenseType } from '../utils/fssaiLicenseForm';

export default function useFssaiLicenseApplicationData() {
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

    const licenseType = getFssaiLicenseType(selectedService?.accessKey);

    const { name: companyNameFallback } = useCompanyNameFallback();
    const [businessName, setBusinessName] = useState('');

    const [applicationRowId, setApplicationRowId] = useState<number | null>(null);
    const [gid, setGid] = useState<string | null>(null);
    const [engagementId, setEngagementId] = useState<string | null>(null);
    const [hasCheckedDraft, setHasCheckedDraft] = useState(false);
    const [currentStep, setCurrentStep] = useState(0);
    const [initialValues, setInitialValues] = useState<FssaiLicenseApplicantDetailsValues>(EMPTY_FSSAI_LICENSE_VALUES);

    useEffect(() => {
        if (!selectedService) return;
        setInitialValues((prev) => ({ ...prev, licenseType }));
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [selectedService?.accessKey]);

    const { directors, isLoadingDirectors, isSavingDirector, loadDirectors, addDirector } = useVendorDirectors(userId, role);

    const [businesses, setBusinesses] = useState<VendorBusiness[]>([]);
    const [isLoadingBusinesses, setIsLoadingBusinesses] = useState(true);

    const [kindOfBusinessRows, setKindOfBusinessRows] = useState<FssaiKindOfBusinessRow[]>([]);
    const [isLoadingKindOfBusiness, setIsLoadingKindOfBusiness] = useState(true);

    useEffect(() => {
        if (!serviceId) return;
        setIsLoadingKindOfBusiness(true);
        getFssaiLicenseKindOfBusinessApi(userId, role, serviceId).then((rows) => {
            setKindOfBusinessRows(rows);
            setIsLoadingKindOfBusiness(false);
        });
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [serviceId]);

    const [selectedFoodProducts, setSelectedFoodProducts] = useState<FssaiFoodProduct[]>([]);
    const [foodProductSearchResults, setFoodProductSearchResults] = useState<FssaiFoodProduct[]>([]);
    const [isFoodSearching, setIsFoodSearching] = useState(false);

    const [vendorDocuments, setVendorDocuments] = useState<VendorServiceDocument[]>([]);
    const [isLoadingVendorDocuments, setIsLoadingVendorDocuments] = useState(false);

    const [stateOptions, setStateOptions] = useState<FssaiLocationOption[]>([]);
    const [isLoadingStates, setIsLoadingStates] = useState(true);
    const [districtOptions, setDistrictOptions] = useState<FssaiLocationOption[]>([]);
    const [isLoadingDistricts, setIsLoadingDistricts] = useState(false);
    const [subDivisionOptions, setSubDivisionOptions] = useState<FssaiLocationOption[]>([]);
    const [isLoadingSubDivisions, setIsLoadingSubDivisions] = useState(false);
    const [villageOptions, setVillageOptions] = useState<FssaiLocationOption[]>([]);
    const [isLoadingVillages, setIsLoadingVillages] = useState(false);

    useEffect(() => {
        getFssaiStatesApi(userId, role).then((rows) => {
            setStateOptions(rows);
            setIsLoadingStates(false);
        });
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);

    const loadDistricts = (stateId: string) => {
        if (!stateId) {
            setDistrictOptions([]);
            return;
        }
        setIsLoadingDistricts(true);
        getFssaiDistrictsApi(userId, role, stateId).then((rows) => {
            setDistrictOptions(rows);
            setIsLoadingDistricts(false);
        });
    };

    const loadSubDivisions = (districtId: string) => {
        if (!districtId) {
            setSubDivisionOptions([]);
            return;
        }
        setIsLoadingSubDivisions(true);
        getFssaiSubdivisionsApi(userId, role, districtId).then((rows) => {
            setSubDivisionOptions(rows);
            setIsLoadingSubDivisions(false);
        });
    };

    const loadVillages = (subDivisionId: string) => {
        if (!subDivisionId) {
            setVillageOptions([]);
            return;
        }
        setIsLoadingVillages(true);
        getFssaiVillagesApi(userId, role, subDivisionId).then((rows) => {
            setVillageOptions(rows);
            setIsLoadingVillages(false);
        });
    };

    useEffect(() => {
        if (!hasCheckedDraft) return;
        if (initialValues.stateId) loadDistricts(initialValues.stateId);
        if (initialValues.districtId) loadSubDivisions(initialValues.districtId);
        if (initialValues.subDivisionId) loadVillages(initialValues.subDivisionId);
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [hasCheckedDraft]);

    useEffect(() => {
        if (selectedService?.serviceId == null) return;
        setIsLoadingVendorDocuments(true);
        getVendorServiceDocumentsApi(userId, role, selectedService.serviceId).then((rows) => {
            setVendorDocuments(rows);
            setIsLoadingVendorDocuments(false);
        });
    }, [selectedService?.serviceId, userId, role]);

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
            setGid(draft?.gid ?? null);
            setEngagementId(draft?.engagementId ?? null);
            const savedForm = draft?.formData?.fssaiLicenseForm as Partial<FssaiLicenseApplicantDetailsValues> | undefined;
            if (savedForm) {
                // eslint-disable-next-line @typescript-eslint/no-unused-vars
                const { foodProductIds: _droppedFoodProductIds, ...restoredForm } = savedForm;
                setInitialValues((prev) => ({ ...prev, ...restoredForm, licenseType }));
            }
            const savedStep = draft?.formData?.currentStep as unknown as number | undefined;
            if (typeof savedStep === 'number') {
                setCurrentStep(Math.min(Math.max(savedStep, 0), FSSAI_LICENSE_STEP_TITLES.length - 1));
            } else if (savedForm) {
                setCurrentStep(FSSAI_LICENSE_STEP_TITLES.length - 1);
            }
            setHasCheckedDraft(true);
        });
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [selectedService?.accessKey, userId, role, navApplicationRowId]);

    useEffect(() => {
        if (!hasCheckedDraft) return;
        setIsLoadingBusinesses(true);
        getVendorBusinessesApi(userId, role, gid).then((rows) => {
            setBusinesses(rows);
            const picked = rows.find((b) => String(b.application_id) === initialValues.businessApplicationId);
            if (picked) {
                setBusinessName(picked.business_name);
                loadDirectors(picked.application_id);
            }
            setIsLoadingBusinesses(false);
        });
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [hasCheckedDraft, gid, userId, role]);

    useEffect(() => {
        if (businessName || !companyNameFallback) return;
        setBusinessName(companyNameFallback);
    }, [businessName, companyNameFallback]);

    const searchFoodProducts = (query: string) => {
        if (!serviceId) return;
        setIsFoodSearching(true);
        searchFssaiLicenseFoodProductsApi(userId, role, query, serviceId).then((rows) => {
            setFoodProductSearchResults(rows);
            setIsFoodSearching(false);
        });
    };

    return {
        userId,
        role,
        navigate,
        selectedService,
        isFetchingService,
        licenseType,
        applicationRowId,
        gid,
        engagementId,
        hasCheckedDraft,
        currentStep,
        setCurrentStep,
        initialValues,
        businessName,
        setBusinessName,
        businesses,
        isLoadingBusinesses,
        kindOfBusinessRows,
        isLoadingKindOfBusiness,
        directors,
        isLoadingDirectors,
        isSavingDirector,
        loadDirectors,
        addDirector,
        selectedFoodProducts,
        setSelectedFoodProducts,
        foodProductSearchResults,
        isFoodSearching,
        searchFoodProducts,
        vendorDocuments,
        isLoadingVendorDocuments,
        stateOptions,
        isLoadingStates,
        districtOptions,
        isLoadingDistricts,
        loadDistricts,
        subDivisionOptions,
        isLoadingSubDivisions,
        loadSubDivisions,
        villageOptions,
        isLoadingVillages,
        loadVillages,
    };
}
