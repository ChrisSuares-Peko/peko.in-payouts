import { SuccessGenericResponse, UserPayload } from '@customtypes/general';
import { ApiClient } from '@src/services/config';

import {
    CustomersAnalytics,
    CustomersAnalyticsResponse,
    GrowthAnalytics,
    GrowthAnalyticsResponse,
    PerformanceBucket,
    RenewalPeriod,
    RenewalPoint,
    RenewalView,
    RenewedVsLostBucket,
    SalesPeriod,
    ServiceCategories,
    ServiceCategoryInput,
    ServiceCategoryRow,
    ServiceCustomers,
    ServiceCustomersResponse,
    ServiceDetail,
    ServiceDetailResponse,
    ServicePeriod,
    ServiceSelection,
    ServicesOverview,
    ServicesOverviewResponse,
    UpcomingRenewalBucket,
} from '../types';
import {
    toCustomersAnalytics,
    toGrowthAnalytics,
    toRenewalSeries,
    toServiceCustomers,
    toServiceDetail,
    toServicesOverview,
} from '../utils/mappers';

const analyticsPath = (payload: UserPayload, path: string) =>
    `${payload.userType}/${payload.userId}/others/analytics/${path}`;

export const getGrowthAnalytics = async (
    payload: UserPayload
): Promise<GrowthAnalytics | false> => {
    try {
        const resp: SuccessGenericResponse<GrowthAnalyticsResponse> = await ApiClient.get(
            analyticsPath(payload, 'growth')
        );
        return toGrowthAnalytics(resp.data);
    } catch (err) {
        return false;
    }
};

// Returns sales and net revenue together, so switching the metric does not refetch.
export const getSalesSeries = async (
    payload: UserPayload,
    period: SalesPeriod
): Promise<PerformanceBucket[]> => {
    try {
        const resp: SuccessGenericResponse<PerformanceBucket[]> = await ApiClient.get(
            analyticsPath(payload, 'performance'),
            { params: { period } }
        );
        return resp.data;
    } catch (err) {
        return [];
    }
};

export const getCustomersAnalytics = async (
    payload: UserPayload
): Promise<CustomersAnalytics | false> => {
    try {
        const resp: SuccessGenericResponse<CustomersAnalyticsResponse> = await ApiClient.get(
            analyticsPath(payload, 'customers')
        );
        return toCustomersAnalytics(resp.data);
    } catch (err) {
        return false;
    }
};

export const getRenewalSeries = async (
    payload: UserPayload,
    view: RenewalView,
    period: RenewalPeriod
): Promise<RenewalPoint[]> => {
    try {
        const resp: SuccessGenericResponse<(RenewedVsLostBucket | UpcomingRenewalBucket)[]> =
            await ApiClient.get(analyticsPath(payload, 'renewals'), { params: { view, period } });
        return toRenewalSeries(resp.data, period);
    } catch (err) {
        return [];
    }
};

export const getServicesOverview = async (
    payload: UserPayload
): Promise<ServicesOverview | false> => {
    try {
        const resp: SuccessGenericResponse<ServicesOverviewResponse> = await ApiClient.get(
            analyticsPath(payload, 'services')
        );
        return toServicesOverview(resp.data);
    } catch (err) {
        return false;
    }
};

export const getServiceDetail = async (
    payload: UserPayload,
    selection: ServiceSelection
): Promise<ServiceDetail | false> => {
    try {
        const resp: SuccessGenericResponse<ServiceDetailResponse> = await ApiClient.get(
            analyticsPath(payload, 'services/detail'),
            { params: { kind: selection.kind, id: selection.id } }
        );
        return toServiceDetail(resp.data);
    } catch (err) {
        return false;
    }
};

export const getServiceCustomers = async (
    payload: UserPayload,
    query: { id: string; period: ServicePeriod; all: boolean }
): Promise<ServiceCustomers | false> => {
    try {
        const resp: SuccessGenericResponse<ServiceCustomersResponse> = await ApiClient.get(
            analyticsPath(payload, 'services/customers'),
            { params: query }
        );
        return toServiceCustomers(resp.data);
    } catch (err) {
        return false;
    }
};

export const getServiceCategories = async (
    payload: UserPayload
): Promise<ServiceCategories | false> => {
    try {
        const resp: SuccessGenericResponse<ServiceCategories> = await ApiClient.get(
            analyticsPath(payload, 'service-categories')
        );
        return resp.data;
    } catch (err) {
        return false;
    }
};

export const putServiceCategory = async (
    payload: UserPayload,
    id: string,
    input: ServiceCategoryInput
): Promise<ServiceCategoryRow | false> => {
    try {
        const resp: SuccessGenericResponse<ServiceCategoryRow> = await ApiClient.put(
            analyticsPath(payload, `service-categories/${id}`),
            input
        );
        return resp.data;
    } catch (err) {
        return false;
    }
};
