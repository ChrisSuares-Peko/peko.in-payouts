import React, { useCallback, useState } from 'react';

import { PlusOutlined } from '@ant-design/icons';
import { Badge, Button, ConfigProvider, Flex, Tabs, Typography } from 'antd';
import { useLocation, useNavigate, useSearchParams } from 'react-router-dom';

import { useAppDispatch } from '@src/hooks/store';
import { showToast } from '@src/slices/apiSlice';

import CompOffRequestModal from '../components/leave/CompOffRequestModal';
import { ESS_LEAVE_THEME } from '../components/leave/essLeaveTheme';
import { InfoTip } from '../components/leave/LeaveOverviewCards';
import LeaveOverviewTab from '../components/leave/LeaveOverviewTab';
import LeaveRequestDrawer, { DrawerTarget } from '../components/leave/LeaveRequestDrawer';
import LeaveRequestModal, { LeaveRequestMode } from '../components/leave/LeaveRequestModal';
import { TIPS, leaveYearText } from '../components/leave/leaveText';
import LeaveTypeDetails from '../components/leave/LeaveTypeDetails';
import MyRequestsTab from '../components/leave/MyRequestsTab';
import PublicHolidaysTab from '../components/leave/PublicHolidaysTab';
import { useLeaveOverview } from '../hooks/useLeaveOverview';
import { useMyRequests } from '../hooks/useMyRequests';

const { Title, Text } = Typography;

type LeaveTab = 'overview' | 'requests' | 'holidays';

// ESS → Leave: Overview · My requests · Public holidays, as in the prototype. Apply for leave
// and Request LOP open the same form (LeaveRequestModal); any request opens in the request
// drawer, from My requests, the Overview or a leave type's details. After any change, the
// cards, activity, requests and details reload. View details on a yearly card shows that
// type's details in place of the tabs, at ?type=<id> (so the browser's Back button works).
const Leaves: React.FC = () => {
    const [activeTab, setActiveTab] = useState<LeaveTab>('overview');
    const [request, setRequest] = useState<{
        mode: LeaveRequestMode;
        typeId: string | null;
    } | null>(null);
    const [drawer, setDrawer] = useState<DrawerTarget | null>(null);
    const { overview, activity, loading, failed, refresh } = useLeaveOverview();
    const myRequests = useMyRequests();
    const refreshRequests = myRequests.refresh;
    const dispatch = useAppDispatch();
    const navigate = useNavigate();
    const location = useLocation();
    const [searchParams, setSearchParams] = useSearchParams();
    const detailsTypeId = searchParams.get('type');
    const [detailsReload, setDetailsReload] = useState(0);

    const openDetails = useCallback(
        (typeId: string) => setSearchParams({ type: typeId }, { state: { fromLeave: true } }),
        [setSearchParams]
    );
    // Back: to where the employee came from (the Overview), or the Overview for a shared link.
    const closeDetails = useCallback(() => {
        if ((location.state as { fromLeave?: boolean } | null)?.fromLeave) navigate(-1);
        else setSearchParams({}, { replace: true });
    }, [location.state, navigate, setSearchParams]);
    const detailsNotFound = useCallback(
        (message: string) => {
            dispatch(showToast({ description: message, variant: 'error' }));
            setSearchParams({}, { replace: true });
        },
        [dispatch, setSearchParams]
    );

    const openRequest = useCallback(
        (mode: LeaveRequestMode, typeId: string | null = null) => setRequest({ mode, typeId }),
        []
    );
    const [compOffOpen, setCompOffOpen] = useState(false);
    const closeRequest = useCallback(() => setRequest(null), []);
    const reloadAll = useCallback(() => {
        refresh();
        refreshRequests();
        setDetailsReload(n => n + 1);
    }, [refresh, refreshRequests]);
    const onSent = useCallback(() => {
        setRequest(null);
        reloadAll();
    }, [reloadAll]);

    const openCount = overview?.openRequests ?? 0;
    const tabItems = [
        {
            key: 'overview' as LeaveTab,
            label: 'Overview',
            children: (
                <LeaveOverviewTab
                    overview={overview}
                    activity={activity}
                    loading={loading}
                    failed={failed}
                    onRetry={refresh}
                    onApplyType={typeId => openRequest('LEAVE', typeId)}
                    onViewDetails={openDetails}
                    onSeeRequests={() => setActiveTab('requests')}
                    onSeeHolidays={() => setActiveTab('holidays')}
                    onOpenRequest={(kind, id) => setDrawer({ kind, id })}
                />
            ),
        },
        {
            key: 'requests' as LeaveTab,
            label: (
                <Flex align="center" gap={6}>
                    My requests
                    {openCount > 0 && <Badge count={openCount} size="small" />}
                </Flex>
            ),
            children: (
                <MyRequestsTab
                    data={myRequests.data}
                    loading={myRequests.loading}
                    filter={myRequests.filter}
                    onFilter={myRequests.setFilter}
                    page={myRequests.page}
                    pageSize={myRequests.pageSize}
                    onPage={myRequests.setPage}
                    onOpen={row => setDrawer({ kind: row.kind, id: row.id })}
                />
            ),
        },
        { key: 'holidays' as LeaveTab, label: 'Public holidays', children: <PublicHolidaysTab /> },
    ];

    return (
        <ConfigProvider theme={ESS_LEAVE_THEME}>
            <div className="w-full">
                {detailsTypeId ? (
                    <LeaveTypeDetails
                        typeId={detailsTypeId}
                        reloadKey={detailsReload}
                        onBack={closeDetails}
                        onApply={typeId => openRequest('LEAVE', typeId)}
                        onOpenRequest={(requestId, kind) =>
                            setDrawer({ kind: kind || 'LEAVE', id: requestId })
                        }
                        onNotFound={detailsNotFound}
                    />
                ) : (
                    <>
                        <Flex justify="space-between" align="start" gap={12} wrap className="mb-5">
                            <div className="min-w-0">
                                <Title level={4} className="text-valueText !mb-0.5">
                                    Leave
                                </Title>
                                {overview && (
                                    <Text className="text-xs text-titleText">
                                        {leaveYearText(overview.leaveYear)}
                                    </Text>
                                )}
                            </div>
                            <Flex gap={8} align="center" wrap>
                                {overview?.compOff?.on && (
                                    <Button onClick={() => setCompOffOpen(true)}>
                                        Request comp off
                                    </Button>
                                )}
                                <Button disabled={!overview} onClick={() => openRequest('LOP')}>
                                    Request LOP
                                </Button>
                                <InfoTip title={TIPS.lop} label="About loss of pay" />
                                <Button
                                    type="primary"
                                    icon={<PlusOutlined />}
                                    disabled={!overview}
                                    onClick={() => openRequest('LEAVE')}
                                >
                                    Apply for leave
                                </Button>
                            </Flex>
                        </Flex>

                        <Tabs
                            activeKey={activeTab}
                            onChange={key => setActiveTab(key as LeaveTab)}
                            items={tabItems}
                        />
                    </>
                )}

                {overview && request && (
                    <LeaveRequestModal
                        // A new form for each opening (and when switching to Request LOP).
                        key={`${request.mode}:${request.typeId ?? ''}`}
                        open
                        mode={request.mode}
                        presetTypeId={request.typeId}
                        overview={overview}
                        onClose={closeRequest}
                        onSent={onSent}
                        onSwitchToLop={() => openRequest('LOP')}
                    />
                )}
                {compOffOpen && (
                    <CompOffRequestModal
                        open
                        expiryDays={overview?.compOff?.expiryDays ?? 0}
                        onClose={() => setCompOffOpen(false)}
                        onSent={() => {
                            setCompOffOpen(false);
                            reloadAll();
                        }}
                    />
                )}
                <LeaveRequestDrawer
                    key={drawer ? `${drawer.kind}:${drawer.id}` : 'closed'}
                    target={drawer}
                    overview={overview}
                    onClose={() => setDrawer(null)}
                    onOpen={setDrawer}
                    onChanged={reloadAll}
                />
            </div>
        </ConfigProvider>
    );
};

export default Leaves;
