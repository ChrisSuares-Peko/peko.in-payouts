import { ReactNode, useState } from 'react';

import { EyeOutlined, RedoOutlined } from '@ant-design/icons';
import { Button, Empty, Flex, Pagination, Select, Skeleton, Typography } from 'antd';
import { useNavigate } from 'react-router-dom';

import { paths } from '@src/routes/paths';

import { GovernmentServiceApplicationV2Item } from '../apis';
import MyApplicationsTable from '../components/myApplications/MyApplicationsTable';
import useApplicationsListApi from '../hooks/useApplicationsListApi';
import { Service } from '../types';
import { resolveGovtServiceFormSegment } from '../utils';
import { isTrademarkProtectionService } from '../utils/trademarkProtectionForm';

const { Text } = Typography;

const STATUS_FILTER_OPTIONS = [
    { value: 'incompleted', label: 'Incompleted' },
    { value: 'completed', label: 'Completed' },
];

const MyApplications = () => {
    const navigate = useNavigate();
    const { applications, isLoading, page, setPage, total, pageSize } = useApplicationsListApi();
    const [statusFilter, setStatusFilter] = useState<string | undefined>(undefined);

    // Client-side filter — the full list is already fetched.
    const visibleRows = applications.filter(row => {
        if (!statusFilter) return true;
        return statusFilter === 'incompleted'
            ? !row.isFormSubmissionComplete
            : row.isFormSubmissionComplete;
    });

    const goToService = (row: GovernmentServiceApplicationV2Item) => {
        if (!row.vendorCatalogId) return;
        const serviceUrl = `${paths.dashboard.governmentServices}/${paths.governmentServices.service}/${Number(row.vendorCatalogId)}`;
        // Trademark Registration, Trademark Objection, Expedited, IEC, Udyam, GST Registration and
        // GST Cancellation are separate forms sharing this same "Continue" button — pick the right
        // one by service name/serviceId rather than assuming Registration.
        const formSegment = resolveGovtServiceFormSegment(row.serviceName, row.variantName, row.serviceId);
        const isObjection = Boolean(row.serviceName?.toLowerCase().includes('objection'));
        // If the vendor has since retired/reassigned this catalog id, the destination page's own
        // catalog lookup will fail — this lets it fall back to the application row's own already-known
        // data instead of bouncing the corporate back to Explore Services.
        const fallbackService: Service | undefined = isObjection
            ? undefined
            : {
                  id: Number(row.vendorCatalogId),
                  // row.serviceId (not hardcoded null) — GST's UI branching (isGstRegistrationService)
                  // reads this off the fallback while the fresh service-list fetch is still in flight.
                  serviceId: row.serviceId ?? null,
                  name: row.serviceName ?? '',
                  slug: '',
                  accessKey: row.vendorCatalogId,
                  description: '',
                  category: row.variantName ?? '',
                  tab: 'Mandatory',
                  duration: '',
                  price: Number(row.amount) || 0,
                  govtFee: 'Free',
              };
        if (row.status === 'SUBMITTED') {
            navigate(`${serviceUrl}/${formSegment}`, {
                state: { applicationRowId: row.id, fallbackService },
            });
            return;
        }
        navigate(serviceUrl, {
            state: { resumeExisting: true, applicationRowId: row.id, fallbackService },
        });
    };

    const goToTracking = (row: GovernmentServiceApplicationV2Item) => {
        navigate(`${paths.dashboard.governmentServices}/${paths.governmentServices.tracking}`, {
            state: { application: row },
        });
    };

    const goToSubscriptionHistory = (row: GovernmentServiceApplicationV2Item) => {
        if (!row.vendorCatalogId) return;
        navigate(
            `${paths.dashboard.governmentServices}/${paths.governmentServices.service}/${Number(row.vendorCatalogId)}/${paths.governmentServices.subscriptions}/${row.subscriptionBid ?? ''}`
        );
    };

    const actionButtonClassName =
        '!h-[35px] !w-[170px] !text-[11px] !rounded-[6px] !bg-white !border-[#ff4f4f] !text-[#ff4f4f] hover:!bg-[#fff5f5] transition-colors';

    const renderActionButton = (row: GovernmentServiceApplicationV2Item) => {
        if (isTrademarkProtectionService(row.serviceId) && row.subscriptionBid) {
            return (
                <Button
                    icon={<EyeOutlined style={{ fontSize: 15 }} />}
                    onClick={() => goToSubscriptionHistory(row)}
                    className={actionButtonClassName}
                >
                    View Subscriptions
                </Button>
            );
        }
        if (row.isFormSubmissionComplete) {
            return (
                <Button
                    icon={<EyeOutlined style={{ fontSize: 15 }} />}
                    onClick={() => goToTracking(row)}
                    className={actionButtonClassName}
                >
                    View Details
                </Button>
            );
        }
        // vendorCatalogId is always present for a row we created, but guarded defensively —
        // goToService is a no-op without it anyway.
        if (!row.vendorCatalogId) return null;
        return (
            <Button
                icon={<RedoOutlined style={{ fontSize: 15 }} />}
                onClick={() => goToService(row)}
                className={actionButtonClassName}
            >
                Continue application
            </Button>
        );
    };

    let tableBody: ReactNode;
    if (isLoading) {
        tableBody = <Skeleton active paragraph={{ rows: 10 }} />;
    } else if (visibleRows.length === 0) {
        tableBody = (
            <Empty
                image={Empty.PRESENTED_IMAGE_SIMPLE}
                description={
                    applications.length === 0
                        ? 'No applications yet'
                        : 'No applications match this filter'
                }
                className="py-10"
            />
        );
    } else {
        tableBody = (
            <MyApplicationsTable rows={visibleRows} renderAction={renderActionButton} />
        );
    }

    return (
        <div className="bg-white min-h-screen p-3 sm:p-6">
            <div className="max-w-[1500px] mx-auto">
                <div className="bg-white border border-[#dbdbdb] rounded-[30px] p-4 sm:p-8">
                    <div className="flex items-center justify-between gap-4 mb-[26px]">
                        <Text className="!text-[24px] !font-medium !text-[#171717] !leading-[1.12]">
                            My Applications
                        </Text>
                        <Select
                            allowClear
                            placeholder="Select Status"
                            options={STATUS_FILTER_OPTIONS}
                            onChange={value => setStatusFilter(value)}
                            className="w-[208px] [&_.ant-select-selector]:!rounded-[8px]"
                        />
                    </div>

                    {tableBody}

                    {total > pageSize && (
                        <Flex justify="end" className="mt-5">
                            <Pagination
                                current={page}
                                total={total}
                                pageSize={pageSize}
                                onChange={setPage}
                                showSizeChanger={false}
                            />
                        </Flex>
                    )}
                </div>
            </div>
        </div>
    );
};

export default MyApplications;
