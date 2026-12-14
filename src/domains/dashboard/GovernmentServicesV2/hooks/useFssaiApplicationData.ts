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
    getFssaiKindOfBusinessApi,
    getFssaiStatesApi,
    getFssaiSubdivisionsApi,
    getFssaiVillagesApi,
    searchFssaiFoodProductsApi,
} from '../apis/fssai';
import { setSelectedService } from '../slices';
import { FssaiApplicantDetailsValues, Service } from '../types';
import { EMPTY_FSSAI_VALUES, FSSAI_STEP_TITLES, KIND_OF_BUSINESS_CATALOGUE } from '../utils/fssaiForm';

// Resolves everything FssaiRegistrationForm needs before it can render: the selected catalog
// service (rehydrated on a direct link, same as useObjectionApplicationData), the saved draft
// (created by ServiceDetail's own Continue → vendor business → payment flow, same as Trademark
// Registration/IEC — this just resumes the row like useObjectionApplicationData.ts/
// useIecApplicationData.ts do, rather than creating one itself), the linked business's name, the
// selected business's own vendor directors (View Business) for the Authorised Person picker, and
// the configured document types. District/Sub Division/Village have no vendor source of their own
// (unlike Kind of Business/Food Product) — FssaiAddressInfoStep.tsx renders them as plain text,
// prefilled by FssaiRegistrationForm.tsx's onPincodeChange from the shared location lookup.
export default function useFssaiApplicationData() {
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

    const { name: companyNameFallback } = useCompanyNameFallback();
    // Starts from the generic fallback, same as before, but overridden once a business is picked
    // from the new Business dropdown (onSelectBusiness in FssaiRegistrationForm.tsx) — mirrors
    // IEC's own useIecApplicationData.ts.
    const [businessName, setBusinessName] = useState('');

    const [applicationRowId, setApplicationRowId] = useState<number | null>(null);
    // Create Lead's (doc v1.1 §6) customer_id — scopes the Business dropdown's list to this
    // application's own vendor account, same as Trademark/IEC's own gid-scoped business list.
    const [gid, setGid] = useState<string | null>(null);
    // Create Order's (doc v1.1 §19) engagement_id — now that FSSAI has a real payment step, this
    // resolves the same way Trademark/IEC's own engagementId does (off the saved draft), feeding
    // the RM card.
    const [engagementId, setEngagementId] = useState<string | null>(null);
    const [hasCheckedDraft, setHasCheckedDraft] = useState(false);
    const [currentStep, setCurrentStep] = useState(0);
    const [initialValues, setInitialValues] = useState<FssaiApplicantDetailsValues>(EMPTY_FSSAI_VALUES);

    const { directors, isLoadingDirectors, isSavingDirector, loadDirectors, addDirector } = useVendorDirectors(userId, role);

    const [businesses, setBusinesses] = useState<VendorBusiness[]>([]);
    const [isLoadingBusinesses, setIsLoadingBusinesses] = useState(true);

   
    const [kindOfBusinessRows, setKindOfBusinessRows] = useState<FssaiKindOfBusinessRow[]>(KIND_OF_BUSINESS_CATALOGUE);
    const [isLoadingKindOfBusiness, setIsLoadingKindOfBusiness] = useState(true);

    useEffect(() => {
        if (!serviceId) return;
        getFssaiKindOfBusinessApi(userId, role, serviceId).then((rows) => {
            if (rows.length > 0) setKindOfBusinessRows(rows);
            setIsLoadingKindOfBusiness(false);
        });
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [serviceId]);

    const [selectedFoodProducts, setSelectedFoodProducts] = useState<FssaiFoodProduct[]>([]);
    const [foodProductSearchResults, setFoodProductSearchResults] = useState<FssaiFoodProduct[]>([]);
    const [isFoodSearching, setIsFoodSearching] = useState(false);

    const [vendorDocuments, setVendorDocuments] = useState<VendorServiceDocument[]>([]);
    const [isLoadingVendorDocuments, setIsLoadingVendorDocuments] = useState(false);

    // Address Info's State -> District -> Sub Division -> Village cascade (smartform/common) —
    // states load once up front; each lower level loads on demand, driven by the level above it.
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

    // Resuming a saved draft that already picked a state/district/sub division — re-fetch each
    // lower level's options so the dropdowns show the right list instead of just the raw saved
    // name, same "re-derive from the fetched list" reasoning as the Business dropdown above.
    useEffect(() => {
        if (!hasCheckedDraft) return;
        if (initialValues.stateId) loadDistricts(initialValues.stateId);
        if (initialValues.districtId) loadSubDivisions(initialValues.districtId);
        if (initialValues.subDivisionId) loadVillages(initialValues.subDivisionId);
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [hasCheckedDraft]);

    // Documents step — vendor's own Service Document checklist for this service_id, filtered down
    // to the entity type's mandatory subset by getFssaiRequiredDocuments (utils/fssaiForm.ts).
    useEffect(() => {
        if (selectedService?.serviceId == null) return;
        setIsLoadingVendorDocuments(true);
        getVendorServiceDocumentsApi(userId, role, selectedService.serviceId).then((rows) => {
            setVendorDocuments(rows);
            setIsLoadingVendorDocuments(false);
        });
    }, [selectedService?.serviceId, userId, role]);

    // Rehydrates selectedService when arriving here directly — same effect as
    // useObjectionApplicationData/useIecApplicationData.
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

    // Doc §4.1 "Open Application"/"Load Saved Draft" — the row already exists by the time this
    // page loads (created by ServiceDetail's Continue → vendor business → payment, same as
    // Trademark/IEC), so this only ever resumes it, never creates one.
    useEffect(() => {
        if (!selectedService?.accessKey) return;
        getGovernmentServiceApplicationApi(userId, role, selectedService.accessKey, navApplicationRowId).then((draft) => {
            setApplicationRowId(draft?.id ?? null);
            setGid(draft?.gid ?? null);
            setEngagementId(draft?.engagementId ?? null);
            const savedForm = draft?.formData?.fssaiForm as Partial<FssaiApplicantDetailsValues> | undefined;
            if (savedForm) {
                // eslint-disable-next-line @typescript-eslint/no-unused-vars
                const { foodProductIds: _droppedFoodProductIds, ...restoredForm } = savedForm;
                setInitialValues((prev) => ({ ...prev, ...restoredForm }));
            }
            const savedStep = draft?.formData?.currentStep as unknown as number | undefined;
            if (typeof savedStep === 'number') {
                setCurrentStep(Math.min(Math.max(savedStep, 0), FSSAI_STEP_TITLES.length - 1));
            } else if (savedForm) {
                setCurrentStep(FSSAI_STEP_TITLES.length - 1);
            }
            setHasCheckedDraft(true);
        });
    }, [selectedService?.accessKey, userId, role, navApplicationRowId]);

    // Business dropdown (same mechanism as Trademark's "Trademark Owner" field) — fetched once the
    // draft lookup resolves a gid (or null, which falls back to every business on this account).
    useEffect(() => {
        if (!hasCheckedDraft) return;
        setIsLoadingBusinesses(true);
        getVendorBusinessesApi(userId, role, gid).then((rows) => {
            setBusinesses(rows);
            // Resuming a draft that already picked a business — re-derive the display name from
            // the fetched list since businessName itself isn't persisted in formData.fssaiForm.
            const picked = rows.find((b) => String(b.application_id) === initialValues.businessApplicationId);
            if (picked) {
                setBusinessName(picked.business_name);
                loadDirectors(picked.application_id);
            }
            setIsLoadingBusinesses(false);
        });
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [hasCheckedDraft, gid, userId, role]);

    // Falls back to the generic company-name hook until a business is actually picked from the
    // dropdown above (or resumed into, via the effect above).
    useEffect(() => {
        if (businessName || !companyNameFallback) return;
        setBusinessName(companyNameFallback);
    }, [businessName, companyNameFallback]);

    
    const searchFoodProducts = (query: string) => {
        if (!serviceId) return;
        setIsFoodSearching(true);
        searchFssaiFoodProductsApi(userId, role, query, serviceId).then((rows) => {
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
