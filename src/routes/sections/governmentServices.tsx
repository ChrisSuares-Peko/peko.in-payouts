import { lazy } from 'react';

const ExploreServices = lazy(
    () => import('@domains/dashboard/GovernmentServicesV2/pages/ExploreServices')
);

const ServiceDetail = lazy(
    () => import('@domains/dashboard/GovernmentServicesV2/pages/ServiceDetail')
);
const DscIndividualForm = lazy(
    () => import('@domains/dashboard/GovernmentServicesV2/pages/DscIndividualForm')
);
const DscCompanyForm = lazy(
    () => import('@domains/dashboard/GovernmentServicesV2/pages/DscCompanyForm')
);

const MyApplications = lazy(
    () => import('@domains/dashboard/GovernmentServicesV2/pages/MyApplications')
);

const ApplicationForm = lazy(
    () => import('@domains/dashboard/GovernmentServices/pages/ApplicationForm')
);

const TrademarkRegistrationForm = lazy(
    () => import('@domains/dashboard/GovernmentServicesV2/pages/TrademarkRegistrationForm')
);

const TrademarkObjectionForm = lazy(
    () => import('@domains/dashboard/GovernmentServicesV2/pages/TrademarkObjectionForm')
);

const TanRegistrationForm = lazy(
    () => import('@domains/dashboard/GovernmentServicesV2/pages/TanRegistrationForm')
);

const GstRegistrationForm = lazy(
    () => import('@domains/dashboard/GovernmentServicesV2/pages/GstRegistrationForm')
);

const PtRegistrationForm = lazy(
    () => import('@domains/dashboard/GovernmentServicesV2/pages/PtRegistrationForm')
);

const GstCancellationForm = lazy(
    () => import('@domains/dashboard/GovernmentServicesV2/pages/GstCancellationForm')
);

const PfRegistrationForm = lazy(
    () => import('@domains/dashboard/GovernmentServicesV2/pages/PfRegistrationForm')
);

const EsiRegistrationForm = lazy(
    () => import('@domains/dashboard/GovernmentServicesV2/pages/EsiRegistrationForm')
);

const GstAmendmentForm = lazy(
    () => import('@domains/dashboard/GovernmentServicesV2/pages/GstAmendmentForm')
);

const ExpeditedTrademarkRegistrationForm = lazy(
    () => import('@domains/dashboard/GovernmentServicesV2/pages/ExpeditedTrademarkRegistrationForm')
);

const FssaiRegistrationForm = lazy(
    () => import('@domains/dashboard/GovernmentServicesV2/pages/FssaiRegistrationForm')
);

const IecRegistrationForm = lazy(
    () => import('@domains/dashboard/GovernmentServicesV2/pages/IecRegistrationForm')
);

const StartupIndiaForm = lazy(
    () => import('@domains/dashboard/GovernmentServicesV2/pages/StartupIndiaForm')
);

const PanCardApplicationForm = lazy(
    () => import('@domains/dashboard/GovernmentServicesV2/pages/PanCardApplicationForm')
);

const FssaiStateLicenseForm = lazy(
    () => import('@domains/dashboard/GovernmentServicesV2/pages/FssaiStateLicenseForm')
);

const FssaiCentralLicenseForm = lazy(
    () => import('@domains/dashboard/GovernmentServicesV2/pages/FssaiCentralLicenseForm')
);

const TrackingPage = lazy(
    () => import('@domains/dashboard/GovernmentServicesV2/pages/TrackingPage')
);
const VirtualOfficeForm = lazy(
    () => import('@domains/dashboard/GovernmentServicesV2/pages/VirtualOfficeForm')
);

const VendorCheckoutReturn = lazy(
    () => import('@domains/dashboard/GovernmentServicesV2/pages/VendorCheckoutReturn')
);

const SuccessPage = lazy(() => import('@domains/dashboard/GovernmentServices/pages/SuccessPage'));

const ApplicationTracking = lazy(
    () => import('@domains/dashboard/GovernmentServices/pages/ApplicationTracking')
);

const UdyamRegistrationForm = lazy(
    () => import('@domains/dashboard/GovernmentServicesV2/pages/UdyamRegistrationForm')
);

const SubscriptionHistory = lazy(
    () => import('@domains/dashboard/GovernmentServicesV2/pages/SubscriptionHistory')
);

const TrademarkProtectionForm = lazy(
    () => import('@domains/dashboard/GovernmentServicesV2/pages/TrademarkProtectionForm')
);

export const governmentServicesRoutes = [
    { element: <ExploreServices />, index: true },
    { path: 'explore', element: <ExploreServices /> },
    { path: 'applications', element: <MyApplications /> },
    { path: 'service/:serviceId', element: <ServiceDetail /> },
    { path: 'service/:serviceId/apply', element: <ApplicationForm /> },
    { path: 'service/:serviceId/virtual-office', element: <VirtualOfficeForm /> },
    { path: 'service/:serviceId/register', element: <TrademarkRegistrationForm /> },
    { path: 'service/:serviceId/objection', element: <TrademarkObjectionForm /> },
    { path: 'service/:serviceId/tan-register', element: <TanRegistrationForm /> },
    { path: 'service/:serviceId/gst-register', element: <GstRegistrationForm /> },
    { path: 'service/:serviceId/pt-register', element: <PtRegistrationForm /> },
    { path: 'service/:serviceId/cancellation', element: <GstCancellationForm /> },
    { path: 'service/:serviceId/pf', element: <PfRegistrationForm /> },
    { path: 'service/:serviceId/esi', element: <EsiRegistrationForm /> },
    { path: 'service/:serviceId/amendment', element: <GstAmendmentForm /> },
    { path: 'service/:serviceId/expedited', element: <ExpeditedTrademarkRegistrationForm /> },
    { path: 'service/:serviceId/fssai', element: <FssaiRegistrationForm /> },
    { path: 'service/:serviceId/iec', element: <IecRegistrationForm /> },
    { path: 'service/:serviceId/startup-india', element: <StartupIndiaForm /> },
    { path: 'service/:serviceId/pan-register', element: <PanCardApplicationForm /> },
    { path: 'service/:serviceId/fssai-state-license', element: <FssaiStateLicenseForm /> },
    { path: 'service/:serviceId/fssai-central-license', element: <FssaiCentralLicenseForm /> },
    { path: 'tracking', element: <TrackingPage /> },
    // Static return URL given to IndiaFilings for their checkout.
    { path: 'checkout-return', element: <VendorCheckoutReturn /> },
    // Static return URL given to IndiaFilings for their checkout.
    { path: 'checkout-return', element: <VendorCheckoutReturn /> },
    { path: 'service/:serviceId/success', element: <SuccessPage /> },
    { path: 'service/:serviceId/dsc-individual', element: <DscIndividualForm /> },
    { path: 'service/:serviceId/dsc-company', element: <DscCompanyForm /> },
    { path: 'application/:applicationId', element: <ApplicationTracking /> },
    { path: 'service/:serviceId/udyam-registration', element: <UdyamRegistrationForm /> },
    { path: 'service/:serviceId/subscriptions', element: <SubscriptionHistory /> },
    { path: 'service/:serviceId/subscriptions/:bid', element: <SubscriptionHistory /> },
    { path: 'service/:serviceId/trademark-protection', element: <TrademarkProtectionForm /> },
];
