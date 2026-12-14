import React, { useCallback, useEffect, useRef, useState } from 'react';

import { DisconnectOutlined, SearchOutlined, WalletOutlined } from '@ant-design/icons';
import { Button, Empty, Flex, Input, Pagination, Select, Tag, Tooltip, Typography } from 'antd';

import GenericTable, { GenericColumns } from '@components/atomic/GenericTable';
import ConfirmationModal from '@components/molecular/modals/ConfirmationModal';
import { useAppSelector } from '@src/hooks/store';
import useIsSystemAdmin from '@src/hooks/useIsSystemAdmin';
import { formattedDateOnly, formattedDateTime } from '@utils/dateFormat';
import { useFindRolesService } from '@utils/findRolesService';
import { snakeCaseToSentenceCase } from '@utils/wordFormat';

import KybOverview from './KybOverview';
import { CTRLPAY_KYB_STATUS_META, CTRLPAY_KYB_STATUS_OPTIONS } from './statusMeta';
import useCtrlPayKyb from '../../hooks/useCtrlPayKyb';
import useDelinkCtrlPayAccount from '../../hooks/useDelinkCtrlPayAccount';
import { CtrlPayConnectionStatus, CtrlPayKybRow, CtrlPayKybStatus } from '../../types/ctrlPayKyb';

const CTRLPAY_KYB_SERVICE = 'CTRLPay KYB';

const MANAGE_CATEGORY = 'Manage';

const initialFilters = {
    searchText: '',
    status: '' as CtrlPayKybStatus | '',
    page: 1,
    itemsPerPage: 10,
};

const CONNECTION_NOTICES: Partial<Record<CtrlPayConnectionStatus, string>> = {
    RECONNECT_REQUIRED: 'Sign-in expired',
    DISCONNECTED: 'Disconnected',
};

const DELINK_CLOSED_HINT =
    'This CTRLPay account has passed KYB approval, so it can no longer be delinked.';

const isPastOnboarding = (row: CtrlPayKybRow) =>
    row.kybStatus === 'APPROVED' || Boolean(row.walletLiveAt);

const delinkDescription = (row: CtrlPayKybRow) => {
    const corporate = row.companyName || row.contactName || 'this corporate';
    const account = row.ctrlPayEmail ? ` ${row.ctrlPayEmail}` : '';
    return `This removes the link between ${corporate} and the CTRLPay account${account}. The corporate has to sign in to CTRLPay again to use it in Peko. The CTRLPay account and wallet stay as they are.`;
};

const DateCell = ({ value, withTime = false }: { value: string | null; withTime?: boolean }) => {
    if (!value) return <Typography.Text className="text-sm">-</Typography.Text>;
    const date = new Date(value);
    return (
        <Typography.Text className="text-sm">
            {withTime ? formattedDateTime(date) : formattedDateOnly(date)}
        </Typography.Text>
    );
};

const CtrlPayKyb = () => {
    const [filters, setFilters] = useState(initialFilters);
    const [searchText, setSearchText] = useState('');
    const debounceTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

    useEffect(
        () => () => {
            if (debounceTimer.current) clearTimeout(debounceTimer.current);
        },
        []
    );

    const handleSearch = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
        const value = e.target.value.trimStart();
        setSearchText(value);
        if (debounceTimer.current) clearTimeout(debounceTimer.current);
        debounceTimer.current = setTimeout(() => {
            setFilters(prev => ({ ...prev, searchText: value.trim(), page: 1 }));
        }, 300);
    }, []);

    const handleStatusFilter = (status: CtrlPayKybStatus | '') => {
        setFilters(prev => ({ ...prev, status, page: 1 }));
    };

    const { isLoading, tableData, count, summary, isSummaryLoading, refetch } =
        useCtrlPayKyb(filters);
    const hasActiveFilters = Boolean(filters.searchText || filters.status);

    const { services } = useAppSelector(state => state.reducer.services) ?? {};
    const kybAccess = useFindRolesService(services?.data, CTRLPAY_KYB_SERVICE, MANAGE_CATEGORY);
    const isSystemAdmin = useIsSystemAdmin();
    const canDelink = isSystemAdmin || Boolean(kybAccess?.update);
    const { delink, isDelinking } = useDelinkCtrlPayAccount();
    const [delinkTarget, setDelinkTarget] = useState<CtrlPayKybRow | null>(null);

    const handleDelink = async () => {
        if (!delinkTarget) return;
        await delink(delinkTarget.corporateId);
        setDelinkTarget(null);
        refetch();
    };

    const closeDelink = () => {
        if (!isDelinking) setDelinkTarget(null);
    };

    const actionColumns: GenericColumns<CtrlPayKybRow> = canDelink
        ? [
              {
                  title: 'Action',
                  key: 'action',
                  width: 110,
                  neverFold: true,
                  render: (_: unknown, row: CtrlPayKybRow) => {
                      if (row.connectionStatus === 'DISCONNECTED') {
                          return (
                              <Typography.Text className="text-sm text-textGreyLight">
                                  -
                              </Typography.Text>
                          );
                      }
                      const closed = isPastOnboarding(row);
                      return (
                          <Tooltip title={closed ? DELINK_CLOSED_HINT : undefined}>
                              <span>
                                  <Button
                                      type="link"
                                      danger
                                      size="small"
                                      icon={<DisconnectOutlined />}
                                      className="!px-0"
                                      disabled={closed}
                                      onClick={() => setDelinkTarget(row)}
                                  >
                                      Delink
                                  </Button>
                              </span>
                          </Tooltip>
                      );
                  },
              },
          ]
        : [];

    const columns: GenericColumns<CtrlPayKybRow> = [
        {
            title: 'Corporate',
            dataIndex: 'companyName',
            key: 'companyName',
            width: 220,
            render: (companyName: string | null, row: CtrlPayKybRow) => {
                const primaryName = companyName || row.contactName || 'Unnamed corporate';
                const secondaryName =
                    row.contactName && row.contactName !== primaryName ? row.contactName : null;
                return (
                    <Flex vertical className="max-w-[220px]">
                        <Typography.Text
                            ellipsis={{ tooltip: primaryName }}
                            className="font-medium text-textHeadings"
                        >
                            {primaryName}
                        </Typography.Text>
                        {secondaryName && (
                            <Typography.Text
                                ellipsis={{ tooltip: secondaryName }}
                                className="text-xs text-textGreyLight"
                            >
                                {secondaryName}
                            </Typography.Text>
                        )}
                        {row.accountNumber && (
                            <Typography.Text className="text-xs text-textGreyLight">
                                {row.accountNumber}
                            </Typography.Text>
                        )}
                    </Flex>
                );
            },
        },
        {
            title: 'Contact',
            dataIndex: 'email',
            key: 'email',
            width: 220,
            render: (email: string | null, row: CtrlPayKybRow) => (
                <Flex vertical className="max-w-[220px]">
                    <Typography.Text ellipsis={{ tooltip: email }} className="text-sm">
                        {email || '-'}
                    </Typography.Text>
                    {row.mobileNo && (
                        <Typography.Text className="text-xs text-textGreyLight">
                            {row.mobileNo}
                        </Typography.Text>
                    )}
                </Flex>
            ),
        },
        {
            title: 'KYB Status',
            dataIndex: 'kybStatus',
            key: 'kybStatus',
            width: 130,
            render: (status: CtrlPayKybStatus) => {
                const meta = CTRLPAY_KYB_STATUS_META[status] ?? CTRLPAY_KYB_STATUS_META.IN_PROGRESS;
                return (
                    <Tag
                        bordered={false}
                        className="!m-0 !rounded-full px-3 py-0.5 text-xs font-medium"
                        style={{ color: meta.color, backgroundColor: meta.bg }}
                    >
                        {meta.label}
                    </Tag>
                );
            },
        },
        {
            title: 'CTRLPay Stage',
            dataIndex: 'applicationStatus',
            key: 'applicationStatus',
            width: 210,
            render: (applicationStatus: string | null, row: CtrlPayKybRow) => {
                const notice = CONNECTION_NOTICES[row.connectionStatus];
                return (
                    <Flex vertical gap={4} align="start">
                        <Typography.Text className="text-sm">
                            {applicationStatus
                                ? snakeCaseToSentenceCase(applicationStatus)
                                : 'Not checked yet'}
                        </Typography.Text>
                        {notice && (
                            <Tooltip title="The corporate has to sign in to CTRLPay again before this stage can refresh.">
                                <Tag
                                    bordered={false}
                                    className="!m-0 !rounded-full !bg-bgLightGray text-xs !text-textGreyColor"
                                >
                                    {notice}
                                </Tag>
                            </Tooltip>
                        )}
                    </Flex>
                );
            },
        },
        {
            title: 'CTRLPay Account',
            dataIndex: 'ctrlPayEmail',
            key: 'ctrlPayEmail',
            width: 210,
            render: (ctrlPayEmail: string | null) => (
                <Typography.Text
                    ellipsis={{ tooltip: ctrlPayEmail }}
                    className="max-w-[210px] text-sm"
                >
                    {ctrlPayEmail || '-'}
                </Typography.Text>
            ),
        },
        {
            title: 'Submitted',
            dataIndex: 'submittedAt',
            key: 'submittedAt',
            width: 150,
            render: (submittedAt: string | null) => <DateCell value={submittedAt} />,
        },
        {
            title: 'Last Change',
            dataIndex: 'kybStatusAt',
            key: 'kybStatusAt',
            width: 190,
            render: (kybStatusAt: string | null) => <DateCell value={kybStatusAt} withTime />,
        },
        {
            title: 'Wallet Live',
            dataIndex: 'walletLiveAt',
            key: 'walletLiveAt',
            width: 150,
            render: (walletLiveAt: string | null) => <DateCell value={walletLiveAt} />,
        },
        ...actionColumns,
    ];

    return (
        <Flex vertical gap={20}>
            <Flex align="center" gap={12}>
                <Flex
                    align="center"
                    justify="center"
                    className="size-10 shrink-0 rounded-xl bg-bgIconCard"
                >
                    <WalletOutlined className="text-xl text-brandColor" />
                </Flex>
                <Flex vertical gap={2}>
                    <Typography.Title level={4} className="!mb-0">
                        CTRLPay KYB
                    </Typography.Title>
                    <Typography.Text className="text-sm text-textBody">
                        KYB progress of every corporate that has linked a CTRLPay wallet. Statuses
                        refresh from CTRLPay every 15 minutes.
                    </Typography.Text>
                </Flex>
            </Flex>

            <KybOverview
                summary={summary}
                loading={isSummaryLoading}
                activeStatus={filters.status}
                onSelectStatus={handleStatusFilter}
            />

            <Flex vertical className="rounded-2xl border border-borderCard bg-white p-4 sm:p-6">
                <Flex
                    gap={12}
                    wrap
                    align="center"
                    justify="space-between"
                    className="border-b border-borderDivider pb-4"
                >
                    <Flex gap={12} wrap align="center" className="w-full sm:w-auto">
                        <Input
                            allowClear
                            prefix={<SearchOutlined className="text-textGreyColor" />}
                            placeholder="Search by company, email, mobile or account number"
                            value={searchText}
                            onChange={handleSearch}
                            maxLength={100}
                            className="w-full sm:w-[340px]"
                        />
                        <Select<CtrlPayKybStatus | undefined>
                            allowClear
                            placeholder="Filter by KYB status"
                            options={CTRLPAY_KYB_STATUS_OPTIONS}
                            value={filters.status || undefined}
                            onChange={value => handleStatusFilter(value || '')}
                            className="w-full sm:w-[190px]"
                        />
                    </Flex>
                    {!isLoading && (
                        <Tag
                            bordered={false}
                            className="!m-0 !rounded-full !bg-bgLightGray px-3 py-1 text-xs font-medium !text-textGreyColor"
                        >
                            {count} {count === 1 ? 'corporate' : 'corporates'}
                        </Tag>
                    )}
                </Flex>

                <Flex vertical className="pt-4">
                    <GenericTable
                        key={canDelink ? 'with-actions' : 'read-only'}
                        columns={columns}
                        dataSource={tableData}
                        loading={isLoading}
                        rowKey="corporateId"
                        locale={{
                            emptyText: (
                                <Empty
                                    image={Empty.PRESENTED_IMAGE_SIMPLE}
                                    description={
                                        hasActiveFilters
                                            ? 'No corporates match your filters.'
                                            : 'No corporate has linked CTRLPay yet.'
                                    }
                                />
                            ),
                        }}
                    />

                    {count > 0 && (
                        <Flex justify="end" className="pt-4">
                            <Pagination
                                current={filters.page}
                                pageSize={filters.itemsPerPage}
                                total={count}
                                showSizeChanger={false}
                                hideOnSinglePage
                                onChange={page => setFilters(prev => ({ ...prev, page }))}
                            />
                        </Flex>
                    )}
                </Flex>
            </Flex>

            <ConfirmationModal
                isOpen={Boolean(delinkTarget)}
                title="Delink CTRLPay account?"
                description={delinkTarget ? delinkDescription(delinkTarget) : undefined}
                okText="Delink"
                isLoading={isDelinking}
                handleSubmit={handleDelink}
                handleCancel={closeDelink}
            />
        </Flex>
    );
};

export default CtrlPayKyb;
