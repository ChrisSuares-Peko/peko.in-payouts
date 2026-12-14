import { useEffect, useMemo, useState } from 'react';

import { useAppDispatch, useAppSelector } from '@src/hooks/store';
import { showToast } from '@src/slices/apiSlice';

import {
    getCustomersAnalytics,
    getGrowthAnalytics,
    getRenewalSeries,
    getSalesSeries,
    getServiceCategories,
    getServiceCustomers,
    getServiceDetail,
    getServicesOverview,
    putServiceCategory,
} from '../api';
import {
    CustomersAnalytics,
    GrowthAnalytics,
    PerformanceBucket,
    RenewalPeriod,
    RenewalPoint,
    RenewalView,
    SalesMetric,
    SalesPeriod,
    SalesPoint,
    ServiceCategories,
    ServiceCategoryInput,
    ServiceCustomers,
    ServiceDetail,
    ServiceKind,
    ServicePeriod,
    ServicesOverview,
} from '../types';
import { toSalesSeries } from '../utils/mappers';
import { accessibleAnalyticsPages } from '../utils/pages';
import { serviceKey } from '../utils/services';

export const useAnalyticsPageAccess = () => {
    const { services, servicesLoadFailed } = useAppSelector(state => state.reducer.services);
    const pages = useMemo(() => accessibleAnalyticsPages(services?.data), [services]);
    return { isLoading: !services && !servicesLoadFailed, pages };
};

const useUserPayload = () => {
    const { role, id } = useAppSelector(state => state.reducer.auth);
    return { userId: id, userType: role };
};

export const useGrowthAnalytics = () => {
    const { userId, userType } = useUserPayload();
    const [isLoading, setIsLoading] = useState(true);
    const [data, setData] = useState<GrowthAnalytics>();

    useEffect(() => {
        let active = true;
        setIsLoading(true);
        getGrowthAnalytics({ userId, userType }).then(response => {
            if (!active) return;
            if (response) setData(response);
            setIsLoading(false);
        });
        return () => {
            active = false;
        };
    }, [userId, userType]);

    return { isLoading, data };
};

// The API returns both metrics per period, so only a period change refetches; the metric toggle is local.
export const useSalesSeries = () => {
    const { userId, userType } = useUserPayload();
    const [metric, setMetric] = useState<SalesMetric>('sales');
    const [period, setPeriod] = useState<SalesPeriod>('month');
    const [isLoading, setIsLoading] = useState(true);
    const [buckets, setBuckets] = useState<PerformanceBucket[]>([]);

    useEffect(() => {
        let active = true;
        setIsLoading(true);
        getSalesSeries({ userId, userType }, period).then(response => {
            if (!active) return;
            setBuckets(response);
            setIsLoading(false);
        });
        return () => {
            active = false;
        };
    }, [userId, userType, period]);

    const series: SalesPoint[] = useMemo(
        () => toSalesSeries(buckets, metric, period),
        [buckets, metric, period]
    );

    return { isLoading, series, metric, setMetric, period, setPeriod };
};

export const useCustomersAnalytics = () => {
    const { userId, userType } = useUserPayload();
    const [isLoading, setIsLoading] = useState(true);
    const [data, setData] = useState<CustomersAnalytics>();

    useEffect(() => {
        let active = true;
        setIsLoading(true);
        getCustomersAnalytics({ userId, userType }).then(response => {
            if (!active) return;
            if (response) setData(response);
            setIsLoading(false);
        });
        return () => {
            active = false;
        };
    }, [userId, userType]);

    return { isLoading, data };
};

export const useRenewalSeries = () => {
    const { userId, userType } = useUserPayload();
    const [view, setView] = useState<RenewalView>('renewedVsLost');
    const [period, setPeriod] = useState<RenewalPeriod>('day');
    const [isLoading, setIsLoading] = useState(true);
    const [series, setSeries] = useState<RenewalPoint[]>([]);

    useEffect(() => {
        let active = true;
        setIsLoading(true);
        getRenewalSeries({ userId, userType }, view, period).then(response => {
            if (!active) return;
            setSeries(response);
            setIsLoading(false);
        });
        return () => {
            active = false;
        };
    }, [userId, userType, view, period]);

    return { isLoading, series, view, setView, period, setPeriod };
};

export const useServicesOverview = () => {
    const { userId, userType } = useUserPayload();
    const [isLoading, setIsLoading] = useState(true);
    const [data, setData] = useState<ServicesOverview>();

    useEffect(() => {
        let active = true;
        setIsLoading(true);
        getServicesOverview({ userId, userType }).then(response => {
            if (!active) return;
            setData(response || undefined);
            setIsLoading(false);
        });
        return () => {
            active = false;
        };
    }, [userId, userType]);

    return { isLoading, data };
};

interface ServiceDetailState {
    key?: string;
    detail?: ServiceDetail;
}

export const useServiceDetail = (kind?: ServiceKind, id?: string) => {
    const { userId, userType } = useUserPayload();
    const [attempt, setAttempt] = useState(0);
    const [state, setState] = useState<ServiceDetailState>({});
    const key = kind && id ? serviceKey({ kind, id }) : undefined;

    useEffect(() => {
        if (!kind || !id) return undefined;
        let active = true;
        getServiceDetail({ userId, userType }, { kind, id }).then(response => {
            if (!active) return;
            setState({ key: serviceKey({ kind, id }), detail: response || undefined });
        });
        return () => {
            active = false;
        };
    }, [userId, userType, kind, id, attempt]);

    const isCurrent = !!key && state.key === key;

    return {
        isLoading: !!key && !isCurrent,
        detail: isCurrent ? state.detail : undefined,
        hasFailed: isCurrent && !state.detail,
        retry: () => {
            setState({});
            setAttempt(count => count + 1);
        },
    };
};

interface ServiceCustomersState {
    key?: string;
    id?: string;
    data?: ServiceCustomers;
}

export const useServiceCustomers = (id: string | undefined, period: ServicePeriod, all = false) => {
    const { userId, userType } = useUserPayload();
    const [attempt, setAttempt] = useState(0);
    const [state, setState] = useState<ServiceCustomersState>({});
    const key = id ? `${id}:${period}:${all}` : undefined;

    useEffect(() => {
        if (!id) return undefined;
        let active = true;
        getServiceCustomers({ userId, userType }, { id, period, all }).then(response => {
            if (!active) return;
            setState({ key: `${id}:${period}:${all}`, id, data: response || undefined });
        });
        return () => {
            active = false;
        };
    }, [userId, userType, id, period, all, attempt]);

    const isCurrent = !!key && state.key === key;
    const showsSameService = !!id && state.id === id;

    return {
        isLoading: !!key && !isCurrent,
        data: isCurrent || showsSameService ? state.data : undefined,
        hasFailed: isCurrent && !state.data,
        retry: () => {
            setState({});
            setAttempt(count => count + 1);
        },
    };
};

interface ServiceCategoriesState {
    isLoading: boolean;
    data?: ServiceCategories;
}

export const useServiceCategories = () => {
    const { userId, userType } = useUserPayload();
    const dispatch = useAppDispatch();
    const [attempt, setAttempt] = useState(0);
    const [state, setState] = useState<ServiceCategoriesState>({ isLoading: true });

    useEffect(() => {
        let active = true;
        setState(current => ({ ...current, isLoading: true }));
        getServiceCategories({ userId, userType }).then(response => {
            if (!active) return;
            setState({ isLoading: false, data: response || undefined });
        });
        return () => {
            active = false;
        };
    }, [userId, userType, attempt]);

    const save = async (id: string, input: ServiceCategoryInput) => {
        const saved = await putServiceCategory({ userId, userType }, id, input);
        if (!saved) return false;
        setState(current => {
            if (!current.data) return current;
            const { categories, services } = current.data;
            const category = saved.category ?? '';
            return {
                ...current,
                data: {
                    categories: categories.includes(category)
                        ? categories
                        : [...categories, category].sort((a, b) => a.localeCompare(b)),
                    services: services.map(row => (row.id === saved.id ? saved : row)),
                },
            };
        });
        dispatch(
            showToast({
                description: `Dashboard category saved for ${saved.name}`,
                variant: 'success',
            })
        );
        return true;
    };

    return {
        isLoading: state.isLoading,
        data: state.data,
        hasFailed: !state.isLoading && !state.data,
        retry: () => setAttempt(count => count + 1),
        save,
    };
};
