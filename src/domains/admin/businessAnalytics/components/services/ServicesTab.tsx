import { useEffect, useMemo, useRef, useState } from 'react';

import { Button, Card, Empty, Flex, Skeleton } from 'antd';
import { useLocation, useNavigate, useSearchParams } from 'react-router-dom';

import AdoptionOverTime from './AdoptionOverTime';
import BestPerforming from './BestPerforming';
import GmvOverTime from './GmvOverTime';
import ServicePerformance from './ServicePerformance';
import TopCustomers from './TopCustomers';
import WhoUsesIt from './WhoUsesIt';
import {
    useServiceCustomers,
    useServiceDetail,
    useServicesOverview,
} from '../../hooks/useBusinessAnalytics';
import { ServiceItem, ServiceKind, ServicePeriod } from '../../types';
import { ALL_CUSTOMERS_PATH, ALL_SERVICES_PATH } from '../../utils/pages';
import {
    ServicesNavigationState,
    resolveSelection,
    toServiceKind,
    toServicePeriod,
} from '../../utils/services';
import { CARD_CLASS } from '../../utils/styles';

const ServicesTab = () => {
    const [searchParams, setSearchParams] = useSearchParams();
    const location = useLocation();
    const navigate = useNavigate();
    const { isLoading, data } = useServicesOverview();
    const [scrollRequest, setScrollRequest] = useState(() =>
        (location.state as ServicesNavigationState | null)?.scrollToDetail ? 1 : 0
    );
    const handledScrollRequest = useRef(0);
    const performanceRef = useRef<HTMLDivElement>(null);

    const list = toServiceKind(searchParams.get('list')) ?? 'service';
    const requestedKind = toServiceKind(searchParams.get('kind'));
    const requestedId = searchParams.get('id');
    const period = toServicePeriod(searchParams.get('period')) ?? 'month';

    const selected = useMemo(
        () =>
            resolveSelection(
                data,
                requestedKind && requestedId ? { kind: requestedKind, id: requestedId } : undefined
            ),
        [data, requestedKind, requestedId]
    );
    const searchItems = useMemo(() => (data ? [...data.services, ...data.plans] : []), [data]);
    const {
        isLoading: isDetailLoading,
        detail,
        hasFailed,
        retry,
    } = useServiceDetail(selected?.kind, selected?.id);
    const topCustomers = useServiceCustomers(
        selected?.kind === 'service' ? selected.id : undefined,
        period
    );

    const hasSelection = Boolean(selected);

    useEffect(() => {
        if (!hasSelection || scrollRequest === handledScrollRequest.current) return;
        handledScrollRequest.current = scrollRequest;
        performanceRef.current?.scrollIntoView?.({ behavior: 'smooth', block: 'start' });
    }, [scrollRequest, hasSelection]);

    const updateParams = (apply: (params: URLSearchParams) => void, replace = false) =>
        setSearchParams(
            params => {
                apply(params);
                return params;
            },
            { replace }
        );

    const openItem = (item: ServiceItem, scrollToDetail: boolean) => {
        updateParams(params => {
            params.set('kind', item.kind);
            params.set('id', item.id);
        });
        if (scrollToDetail) setScrollRequest(count => count + 1);
    };

    const changeList = (next: ServiceKind) =>
        updateParams(params => params.set('list', next), true);

    const changePeriod = (next: ServicePeriod) =>
        updateParams(params => params.set('period', next), true);

    if (isLoading) return <Skeleton active paragraph={{ rows: 12 }} />;

    if (!data || !selected) {
        return (
            <Card className={CARD_CLASS}>
                <Empty
                    image={Empty.PRESENTED_IMAGE_SIMPLE}
                    description={
                        data ? 'No services yet' : 'Services could not be loaded right now'
                    }
                />
            </Card>
        );
    }

    return (
        <Flex vertical gap={28}>
            <BestPerforming
                overview={data}
                list={list}
                onListChange={changeList}
                selectedKey={selected.key}
                onSelect={item => openItem(item, true)}
                onViewAll={() =>
                    navigate({
                        pathname: ALL_SERVICES_PATH,
                        search: new URLSearchParams({ list }).toString(),
                    })
                }
            />
            <Flex vertical gap={28} ref={performanceRef} className="scroll-mt-4">
                <ServicePerformance
                    items={searchItems}
                    selected={selected}
                    detail={detail}
                    isLoading={isDetailLoading}
                    period={period}
                    onPeriodChange={changePeriod}
                    onSelect={item => openItem(item, false)}
                />
                {isDetailLoading && <Skeleton active paragraph={{ rows: 10 }} />}
                {hasFailed && (
                    <Card className={CARD_CLASS}>
                        <Empty
                            image={Empty.PRESENTED_IMAGE_SIMPLE}
                            description={`${selected.name} could not be loaded right now`}
                        >
                            <Button onClick={retry}>Try again</Button>
                        </Empty>
                    </Card>
                )}
                {detail && (
                    <>
                        <WhoUsesIt detail={detail} period={period} />
                        {detail.kind === 'service' && (
                            <TopCustomers
                                index={4}
                                detail={detail}
                                period={period}
                                customers={topCustomers.data}
                                isLoading={topCustomers.isLoading}
                                hasFailed={topCustomers.hasFailed}
                                onRetry={topCustomers.retry}
                                onViewAll={() =>
                                    navigate({
                                        pathname: ALL_CUSTOMERS_PATH,
                                        search: new URLSearchParams({
                                            list,
                                            kind: detail.kind,
                                            id: detail.id,
                                            period,
                                        }).toString(),
                                    })
                                }
                            />
                        )}
                        <AdoptionOverTime
                            index={detail.kind === 'service' ? 5 : 4}
                            detail={detail}
                            period={period}
                            onPeriodChange={changePeriod}
                        />
                        <GmvOverTime
                            index={detail.kind === 'service' ? 6 : 5}
                            detail={detail}
                            period={period}
                        />
                    </>
                )}
            </Flex>
        </Flex>
    );
};

export default ServicesTab;
