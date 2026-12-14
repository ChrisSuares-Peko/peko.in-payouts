import { useEffect, useState } from 'react';

import { useLocation, useNavigate, useParams } from 'react-router-dom';

import { getStates } from '@domains/dashboard/profile/api/general';
import useBasicInfoApi from '@domains/dashboard/profile/hooks/useBasicInfoApi';
import { useCompanyNameFallback } from '@domains/dashboard/profile/hooks/useCompanyNameFallback';
import { useAppDispatch, useAppSelector } from '@src/hooks/store';
import { paths } from '@src/routes/paths';

import {
    VendorBusiness,
    VendorServiceDocument,
    getGovernmentServiceApplicationApi,
    getGovtServicesListApi,
    getVendorBusinessesApi,
    getVendorServiceDocumentsApi,
} from '../apis';
import { mapApiItem } from './useGovtServicesListApi';
import { setSelectedService } from '../slices';
import { Service } from '../types';
import { getServiceDetailByAccessKey, resolveGovtServiceFormSegment } from '../utils';
import { EMPTY_PROFILE_VALUES } from '../utils/serviceDetailForm';
import {
    EMPTY_TRADEMARK_PROTECTION_FIELDS,
    TrademarkProtectionSubscriptionFields,
    isTrademarkProtectionService,
} from '../utils/trademarkProtectionForm';

export default function useServiceDetailData() {
    const { serviceId } = useParams<{ serviceId: string }>();
    const navigate = useNavigate();
    const location = useLocation();
    // Only set when arriving via "Complete form submission" on My Applications; a plain "Apply
    // Now" click carries no state and always lands on a fresh registration form.
    const navState = location.state as {
        resumeExisting?: boolean;
        applicationRowId?: number;
        fallbackService?: Service;
    } | null;
    const resumeExisting = Boolean(navState?.resumeExisting);
    // Identifies exactly which application row to resume — without it, the draft lookup below
    // would resolve to whichever application for this service is most recently created, not
    // necessarily the one whose "Continue application" button was clicked (see MyApplications.tsx).
    const applicationRowId = navState?.applicationRowId ?? null;

    const fallbackService = navState?.fallbackService ?? null;
    const dispatch = useAppDispatch();
    const [isFetching, setIsFetching] = useState(false);

    const { role, id: userId } = useAppSelector(state => state.reducer.auth);
    const reduxService = useAppSelector(state => state.reducer.governmentServices.selectedService);
    const servicesList = useAppSelector(state => state.reducer.governmentServices.servicesList);
    const serviceIdNum = Number(serviceId);

    const { data: basicInfo, isLoading: isBasicInfoLoading } = useBasicInfoApi({});
    const { name: companyName } = useCompanyNameFallback();
    const [profileValues, setProfileValues] = useState(EMPTY_PROFILE_VALUES);
    const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
    const [hasHydratedName, setHasHydratedName] = useState(false);
    const [hasHydratedBasicInfo, setHasHydratedBasicInfo] = useState(false);
    const [hasHydratedPan, setHasHydratedPan] = useState(false);
    // A previously-saved draft takes priority over the profile/company hooks' fresh data below —
    // nothing else prefills until we know whether one exists, avoiding a race between the two.
    const [hasCheckedDraft, setHasCheckedDraft] = useState(false);
    const [draftProfile, setDraftProfile] = useState<Record<string, string> | null>(null);
    const [hasHydratedVendorBusiness, setHasHydratedVendorBusiness] = useState(false);
    const [vendorDocuments, setVendorDocuments] = useState<VendorServiceDocument[]>([]);
    const [verifiedPan, setVerifiedPan] = useState('');
    // True once PAN is auto-filled from a trusted source (saved draft or Business List match) —
    // hides Verify; reset the moment the corporate edits the field.
    const [isPanPrefilled, setIsPanPrefilled] = useState(false);
    const [statesList, setStatesList] = useState<{ label: string; value: string }[]>([]);

    useEffect(() => {
        getStates().then(data => {
            if (data) setStatesList(data.states);
        });
    }, []);

    // Hydration completes once the fetch finishes loading (not once data shows up), so an empty
    // profile still unblocks the form. Held until hasCheckedDraft so a saved draft always wins.
    useEffect(() => {
        if (!hasCheckedDraft || hasHydratedName) return;
        const draftName = draftProfile?.legalBusinessName;
        if (draftName) {
            setProfileValues(prev => ({ ...prev, legalBusinessName: draftName }));
        } else if (companyName) {
            setProfileValues(prev => ({ ...prev, legalBusinessName: companyName }));
        }
        if (!isBasicInfoLoading) {
            setHasHydratedName(true);
        }
    }, [hasCheckedDraft, draftProfile, companyName, hasHydratedName, isBasicInfoLoading]);

    useEffect(() => {
        if (!hasCheckedDraft || hasHydratedBasicInfo) return;
        if (draftProfile) {
            setProfileValues(prev => ({
                ...prev,
                stateOfRegistration: draftProfile.stateOfRegistration || prev.stateOfRegistration,
                name: draftProfile.name || prev.name,
                email: draftProfile.email || prev.email,
                phoneNumber: draftProfile.phoneNumber || prev.phoneNumber,
            }));
        } else if (basicInfo) {
            setProfileValues(prev => ({
                ...prev,
                stateOfRegistration: basicInfo.state ?? prev.stateOfRegistration,
                name: basicInfo.contactPersonName ?? prev.name,
                email: basicInfo.email ?? prev.email,
                phoneNumber: basicInfo.mobileNo ?? prev.phoneNumber,
            }));
        }
        if (!isBasicInfoLoading) {
            setHasHydratedBasicInfo(true);
        }
    }, [hasCheckedDraft, draftProfile, basicInfo, hasHydratedBasicInfo, isBasicInfoLoading]);

    // PAN is deliberately NOT auto-filled from the company's profile PAN — it needs its own vendor
    // verification and may differ, so it starts blank unless a prior draft saved one. Entity Type
    // rides along here too since it's derived from this same PAN.
    useEffect(() => {
        if (!hasCheckedDraft || hasHydratedPan) return;
        if (draftProfile?.pan) {
            setProfileValues(prev => ({
                ...prev,
                pan: draftProfile.pan,
                entityType: draftProfile.entityType || prev.entityType,
            }));
            setIsPanPrefilled(true);
        }
        setHasHydratedPan(true);
    }, [hasCheckedDraft, draftProfile, hasHydratedPan]);

    const selectedService = reduxService?.id === serviceIdNum ? reduxService : null;

    // Existing draft for this service — its saved profile values take priority over the
    // profile/company hooks above (see hasCheckedDraft gating there). The redirect straight into
    // the Trademark form below only fires when resumeExisting is set.
    useEffect(() => {
        if (!selectedService?.accessKey || hasCheckedDraft) return;
        // The draft lookup only matters for the resumeExisting redirect below — skip the network
        // call entirely for a plain "Apply Now" visit, which always lands on a fresh form anyway.
        if (!resumeExisting) {
            setHasCheckedDraft(true);
            return;
        }
        getGovernmentServiceApplicationApi(
            userId,
            role,
            selectedService.accessKey,
            applicationRowId
        ).then(draft => {
            if (draft?.paymentStatus === 'COMPLETED') {
               
                const formSegment = resolveGovtServiceFormSegment(
                    selectedService.name,
                    selectedService.category,
                    selectedService.serviceId
                );
                navigate(
                    `${paths.dashboard.governmentServices}/${paths.governmentServices.service}/${selectedService.id}/${formSegment}`,
                    { state: { applicationRowId: draft.id } }
                );
                return;
            }
            const profile = draft?.formData?.profile as Record<string, string> | undefined;
            setDraftProfile(profile ?? null);
            setHasCheckedDraft(true);
        });
    }, [
        selectedService?.accessKey,
        hasCheckedDraft,
        userId,
        role,
        navigate,
        selectedService?.id,
        selectedService?.name,
        selectedService?.category,
        selectedService?.serviceId,
        resumeExisting,
        applicationRowId,
    ]);

    // Catalog-sourced services (Trademark et al.) get their accessKey from the vendor catalog row
    // id, not the old fixed list's govt_* strings.
    const isVendorCatalogService = Boolean(
        selectedService && !selectedService.accessKey.startsWith('govt_')
    );
    // Trademark Objection has no document upload step of its own — skip the Required documents
    // panel for it entirely rather than showing a list that's never actually collected.
    const isTrademarkObjectionService = Boolean(
        selectedService?.name?.toLowerCase().includes('objection')
    );
    // Trademark Protection (Service ID 560) is a subscription onto an EXISTING, already-accepted
    // business — it picks from a filtered Business List instead of creating a new one, so the
    // generic "firstCreated" auto-prefill below is skipped for it (see the eligible-businesses
    // effect further down).
    const isSubscriptionService = isTrademarkProtectionService(selectedService?.serviceId);

    // IndiaFilings vendor business prefill (doc §22). No Select Business dropdown any more — when
    // the corporate has more than one registered business, this just picks the earliest-created
    // one deterministically (same "firstCreated" convention useTanApplicationData.ts's own vendor
    // business resolution uses) rather than asking them to choose. Create Business is unconditional
    // either way on Continue — this effect only prefills the profile form fields.
    useEffect(() => {
        if (!isVendorCatalogService || isSubscriptionService || hasHydratedVendorBusiness || !hasHydratedName) return;
        getVendorBusinessesApi(userId, role).then(businesses => {
            const firstCreated = businesses.reduce<VendorBusiness | null>(
                (earliest, b) => (!earliest || b.application_id < earliest.application_id ? b : earliest),
                null
            );
            if (firstCreated) {
                setProfileValues(prev => ({
                    ...prev,
                    legalBusinessName: firstCreated.business_name || prev.legalBusinessName,
                    pan: firstCreated.pan || prev.pan,
                    entityType: firstCreated.constitution || prev.entityType,
                }));
                if (firstCreated.pan) setIsPanPrefilled(true);
            }
            setHasHydratedVendorBusiness(true);
        });
    }, [isVendorCatalogService, isSubscriptionService, hasHydratedVendorBusiness, hasHydratedName, userId, role]);

    // Trademark Protection's own Business List. Real vendor data (confirmed via the actual
    // /vendor-businesses response) never returns an "accepted" application_status in sandbox —
    // every business comes back "Pending" — so filtering on it left this dropdown permanently
    // empty. Every business under the gid is listed instead; picking one prefills profileValues
    // (so the existing PAN/entity/name fields stay the single source of truth for the
    // payment/Create-Order step) and captures its bid for the subscription payload.
    const [eligibleBusinesses, setEligibleBusinesses] = useState<VendorBusiness[]>([]);
    const [isLoadingEligibleBusinesses, setIsLoadingEligibleBusinesses] = useState(true);
    const [subscriptionFields, setSubscriptionFields] = useState<TrademarkProtectionSubscriptionFields>(
        EMPTY_TRADEMARK_PROTECTION_FIELDS
    );
    const [selectedBusinessId, setSelectedBusinessId] = useState('');
    const [selectedBusinessBid, setSelectedBusinessBid] = useState('');

    useEffect(() => {
        if (!isSubscriptionService) {
            setIsLoadingEligibleBusinesses(false);
            return;
        }
        getVendorBusinessesApi(userId, role).then(businesses => {
            setEligibleBusinesses(businesses);
            setIsLoadingEligibleBusinesses(false);
        });
    }, [isSubscriptionService, userId, role]);

    const onSelectEligibleBusiness = (applicationId: string) => {
        const business = eligibleBusinesses.find(b => String(b.application_id) === applicationId);
        if (!business) return;
        setSelectedBusinessId(applicationId);
        setSelectedBusinessBid(business.bid != null ? String(business.bid) : '');
        setProfileValues(prev => ({
            ...prev,
            legalBusinessName: business.business_name || prev.legalBusinessName,
            pan: business.pan || prev.pan,
            entityType: business.constitution || prev.entityType,
            stateOfRegistration: business.state || prev.stateOfRegistration,
        }));
        setIsPanPrefilled(Boolean(business.pan));
    };

    const onSubscriptionFieldChange = (field: keyof TrademarkProtectionSubscriptionFields, value: string) => {
        setSubscriptionFields(prev => ({ ...prev, [field]: value }));
    };

    // Required documents (v4/docs/Service) — fetched from the vendor for catalog-sourced services.
    useEffect(() => {
        if (
            !isVendorCatalogService ||
            isTrademarkObjectionService ||
            isSubscriptionService ||
            selectedService?.serviceId == null
        )
            return;
        getVendorServiceDocumentsApi(userId, role, selectedService.serviceId).then(
            setVendorDocuments
        );
    }, [
        isVendorCatalogService,
        isTrademarkObjectionService,
        isSubscriptionService,
        selectedService?.serviceId,
        userId,
        role,
    ]);

    // Rehydrates selectedService on a direct link/refresh (servicesList is empty in Redux then).
   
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

        setIsFetching(true);
        getGovtServicesListApi(userId, role).then(rawData => {
            const match = rawData.map(mapApiItem).find(s => s.id === serviceIdNum);
            if (match) {
                dispatch(setSelectedService(match));
            } else {
                navigate(`${paths.dashboard.governmentServices}/explore`);
            }
            setIsFetching(false);
        });
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [serviceIdNum]);

    const detail = selectedService
        ? getServiceDetailByAccessKey(selectedService.accessKey)
        : undefined;
    const documents = isVendorCatalogService
        ? vendorDocuments.map(doc => doc.doc_name)
        : (detail?.documents ?? []);
    // Trademark Protection never runs the "firstCreated" auto-prefill effect (it hydrates from the
    // eligible-business picker instead), so hasHydratedVendorBusiness would otherwise never flip
    // true and leave this skeleton showing forever.
    const isProfileLoading =
        !hasHydratedName ||
        !hasHydratedBasicInfo ||
        !hasHydratedPan ||
        (isVendorCatalogService && !isSubscriptionService && !hasHydratedVendorBusiness);

    return {
        userId,
        role,
        dispatch,
        navigate,
        selectedService,
        isFetching,
        resumeExisting,
        hasCheckedDraft,
        isVendorCatalogService,
        documents,
        statesList,
        isProfileLoading,
        profileValues,
        setProfileValues,
        fieldErrors,
        setFieldErrors,
        verifiedPan,
        setVerifiedPan,
        isPanPrefilled,
        setIsPanPrefilled,
        isSubscriptionService,
        eligibleBusinesses,
        isLoadingEligibleBusinesses,
        selectedBusinessId,
        selectedBusinessBid,
        onSelectEligibleBusiness,
        subscriptionFields,
        onSubscriptionFieldChange,
    };
}
