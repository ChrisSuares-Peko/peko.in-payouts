import { useState } from 'react';

import { CreditCardOutlined, ReloadOutlined } from '@ant-design/icons';
import {
    Alert,
    Button,
    Empty,
    Flex,
    Form,
    Input,
    Modal,
    Pagination,
    Select,
    Tag,
    Tooltip,
    Typography,
} from 'antd';

import GenericTable from '@components/atomic/GenericTable';
import useIndianStates from '@hooks/useIndianStates';
import { useAppDispatch, useAppSelector } from '@src/hooks/store';
import { showToast } from '@src/slices/apiSlice';
import { formattedDateTime } from '@utils/dateFormat';
import { formatNumberWithLocalString } from '@utils/priceFormat';
import { addressLineRegex } from '@utils/regex';

import PurchaseDetailDrawer from './PurchaseDetailDrawer';
import { STATE_META, STATE_OPTIONS, VENDOR_CALL_META, failureText } from './statusMeta';
import {
    requestPhysicalCardRefund,
    retryPhysicalCardPurchase,
} from '../../api/corporateCardPhysicalPurchases';
import usePhysicalCardPurchases from '../../hooks/usePhysicalCardPurchases';
import {
    PhysicalPurchaseRow,
    PhysicalPurchaseShipping,
    PhysicalPurchaseState,
} from '../../types/corporateCardPhysicalPurchases';

type ActionKind = 'retry' | 'refund';

interface ShippingForm {
    addressLine1: string;
    addressLine2?: string;
    city: string;
    state: string;
    pinCode: string;
}

const onlyDigits = (value: string) => value.replace(/\D/g, '');

const addressLines = (shipping: PhysicalPurchaseShipping | null) => {
    if (!shipping) return [];
    const street = [shipping.addressLine1, shipping.addressLine2].filter(Boolean).join(', ');
    const locality = [shipping.city, shipping.state].filter(Boolean).join(', ');
    return [street, [locality, shipping.pinCode].filter(Boolean).join(' - ')].filter(Boolean);
};

const ACTION_TITLE: Record<ActionKind, string> = {
    retry: 'Retry card allocation',
    refund: 'Refund this payment',
};

const ACTION_OK_TEXT: Record<ActionKind, string> = {
    retry: 'Retry allocation',
    refund: 'Send refund',
};

const initialFilters = {
    state: '' as PhysicalPurchaseState | '',
    search: '',
    page: 1,
    itemsPerPage: 10,
};

const errorText = (error: unknown, fallback: string) => {
    const message = (error as { response?: { data?: { message?: string } } })?.response?.data
        ?.message;
    return message || fallback;
};

const CorporateCardPhysicalPurchases = () => {
    const dispatch = useAppDispatch();
    const { role, id } = useAppSelector(state => state.reducer.auth);
    const [filters, setFilters] = useState(initialFilters);
    const [searchDraft, setSearchDraft] = useState('');
    const [detailRow, setDetailRow] = useState<PhysicalPurchaseRow | null>(null);
    const [action, setAction] = useState<{ kind: ActionKind; row: PhysicalPurchaseRow } | null>(
        null
    );
    const [note, setNote] = useState('');
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [isEditingAddress, setIsEditingAddress] = useState(false);
    const [form] = Form.useForm<ShippingForm>();
    const { stateOptions } = useIndianStates();

    const { isLoading, tableData, count, summary, refetch } = usePhysicalCardPurchases(filters);

    const openAction = (kind: ActionKind, row: PhysicalPurchaseRow) => {
        setNote('');
        setIsEditingAddress(kind === 'retry' && !row.hasShippingAddress);
        setAction({ kind, row });
    };

    const applySearch = () => {
        setFilters(prev => ({ ...prev, search: searchDraft.trim(), page: 1 }));
    };

    const runAction = async () => {
        if (!action) return;
        const { kind, row } = action;

        if (kind === 'refund' && !note.trim()) {
            dispatch(
                showToast({ variant: 'error', description: 'Please add a note explaining the refund.' })
            );
            return;
        }
        let shipping: PhysicalPurchaseShipping | undefined;
        if (kind === 'retry' && isEditingAddress) {
            try {
                shipping = await form.validateFields();
            } catch {
                return;
            }
        }

        setIsSubmitting(true);
        try {
            if (kind === 'retry') {
                const resp = await retryPhysicalCardPurchase(role, id, row.paymentRefId, shipping);
                dispatch(
                    showToast({
                        variant: resp.data?.allocated ? 'success' : 'error',
                        description: resp.data?.allocated
                            ? 'The card was allocated.'
                            : failureText(resp.data) || 'The card could not be allocated.',
                    })
                );
            } else {
                const resp = await requestPhysicalCardRefund(role, id, row.paymentRefId, note.trim());
                dispatch(
                    showToast({
                        variant: 'success',
                        description: resp.message || 'Refund sent to the payment gateway.',
                    })
                );
            }
            setAction(null);
            refetch(true);
        } catch (error) {
            dispatch(
                showToast({
                    variant: 'error',
                    description: errorText(error, 'The action could not be completed.'),
                })
            );
        } finally {
            setIsSubmitting(false);
        }
    };

    const columns = [
        {
            title: 'Payment ref',
            dataIndex: 'paymentRefId',
            key: 'paymentRefId',
            width: 170,
            render: (val: string, row: PhysicalPurchaseRow) => (
                <Flex vertical gap={2}>
                    <Typography.Link className="font-mono text-xs" onClick={() => setDetailRow(row)}>
                        {val}
                    </Typography.Link>
                    <Typography.Text className="text-xs text-textGreyLight">
                        {row.transactionDate ? formattedDateTime(new Date(row.transactionDate)) : '-'}
                    </Typography.Text>
                </Flex>
            ),
        },
        {
            title: 'Corporate',
            dataIndex: 'corporateName',
            key: 'corporateName',
            width: 190,
            render: (val: string | null, row: PhysicalPurchaseRow) => (
                <Typography.Text
                    ellipsis={{ tooltip: val || undefined }}
                    className="font-medium text-textHeadings"
                >
                    {val || (row.corporateId ? `Corporate #${row.corporateId}` : '-')}
                </Typography.Text>
            ),
        },
        {
            title: 'Amount',
            dataIndex: 'amount',
            key: 'amount',
            width: 120,
            render: (val: string | number | null, row: PhysicalPurchaseRow) => (
                <Flex vertical gap={2}>
                    <Typography.Text className="font-medium">
                        ₹{formatNumberWithLocalString(Number(val || 0))}
                    </Typography.Text>
                    <Typography.Text className="text-xs text-textGreyLight">
                        {row.quantity ? `${row.quantity} card${row.quantity > 1 ? 's' : ''}` : '-'}
                    </Typography.Text>
                </Flex>
            ),
        },
        {
            title: 'Status',
            dataIndex: 'state',
            key: 'state',
            width: 150,
            render: (state: PhysicalPurchaseState, row: PhysicalPurchaseRow) => {
                const meta = STATE_META[state];
                return (
                    <Flex vertical gap={4} align="start">
                        <Tag
                            className="rounded-full border-0 px-3 py-0.5 text-xs font-medium"
                            style={{ color: meta.color, backgroundColor: meta.bg }}
                        >
                            {meta.label}
                        </Tag>
                        {row.cardLast4 && (
                            <Typography.Text className="font-mono text-xs text-textGreyLight">
                                •••• {row.cardLast4}
                            </Typography.Text>
                        )}
                    </Flex>
                );
            },
        },
        {
            title: 'Why it failed',
            dataIndex: 'failureReason',
            key: 'failureReason',
            width: 240,
            render: (_: unknown, row: PhysicalPurchaseRow) => {
                const text = failureText(row);
                const vendor = row.vendorCall ? VENDOR_CALL_META[row.vendorCall] : null;
                if (!text && !vendor) return <Typography.Text>-</Typography.Text>;
                return (
                    <Flex vertical gap={2}>
                        <Typography.Text
                            ellipsis={{ tooltip: text || undefined }}
                            className="text-sm text-textBody"
                        >
                            {text || '-'}
                        </Typography.Text>
                        {vendor && (
                            <Tooltip title={vendor.help}>
                                <Typography.Text className="text-xs text-textGreyLight underline decoration-dotted">
                                    {vendor.label}
                                </Typography.Text>
                            </Tooltip>
                        )}
                    </Flex>
                );
            },
        },
        {
            title: 'Action',
            key: 'action',
            width: 200,
            render: (_: unknown, row: PhysicalPurchaseRow) => {
                if (row.canRetry || row.canRefund) {
                    return (
                        <Flex gap={8} wrap>
                            {row.canRetry && (
                                <Button size="small" type="primary" onClick={() => openAction('retry', row)}>
                                    Retry
                                </Button>
                            )}
                            {row.canRefund && (
                                <Button size="small" danger onClick={() => openAction('refund', row)}>
                                    Refund
                                </Button>
                            )}
                        </Flex>
                    );
                }
                return (
                    <Tooltip title={row.blockedReason || undefined}>
                        <Typography.Text className="text-xs italic text-textGreyLight">
                            {row.needsReconcile ? 'Reconcile first' : 'No action'}
                        </Typography.Text>
                    </Tooltip>
                );
            },
        },
    ];

    const unverified = tableData.some(row => row.unverified);
    const actionRow = action?.row;

    return (
        <Flex vertical gap={20}>
            <Flex align="center" gap={12}>
                <div className="flex size-10 items-center justify-center rounded-xl bg-bgIconCard">
                    <CreditCardOutlined className="text-xl text-brandColor" />
                </div>
                <Flex vertical gap={2}>
                    <Typography.Title level={4} className="!mb-0">
                        Physical Card Purchases
                    </Typography.Title>
                    <Typography.Text className="text-sm text-textBody">
                        Every payment taken for an extra physical card. Where the money was collected
                        but no card was allocated, the reason is shown here with the option to retry
                        the order or record a refund.
                    </Typography.Text>
                </Flex>
            </Flex>

            {unverified && (
                <Alert
                    type="warning"
                    showIcon
                    message="Corporate Cards could not be reached"
                    description="Whether a card exists for these payments is unknown, so retry and refund are disabled. Refresh once the service is back."
                />
            )}

            <div className="rounded-2xl border border-borderCard bg-white p-4 sm:p-6">
                <Flex
                    gap={12}
                    wrap
                    align="center"
                    justify="space-between"
                    className="border-b border-borderDivider pb-4"
                >
                    <Flex gap={12} wrap align="center">
                        <Input.Search
                            allowClear
                            placeholder="Payment ref, corporate or reason"
                            value={searchDraft}
                            onChange={event => setSearchDraft(event.target.value)}
                            onSearch={applySearch}
                            className="w-full sm:w-[260px]"
                        />
                        <Select<PhysicalPurchaseState | undefined>
                            allowClear
                            placeholder="Filter by status"
                            options={STATE_OPTIONS}
                            value={filters.state || undefined}
                            onChange={value =>
                                setFilters(prev => ({ ...prev, state: value || '', page: 1 }))
                            }
                            className="w-full sm:w-[190px]"
                        />
                        <Button icon={<ReloadOutlined />} onClick={() => refetch(true)}>
                            Refresh
                        </Button>
                    </Flex>
                    {!isLoading && (
                        <Flex gap={8} wrap>
                            {summary.FAILED ? (
                                <Tag className="rounded-full border-0 bg-[#FEF3F2] px-3 py-1 text-xs font-medium text-[#D92D20]">
                                    {summary.FAILED} not allocated
                                </Tag>
                            ) : null}
                            <Tag className="rounded-full border-0 bg-bgLightGray px-3 py-1 text-xs font-medium text-textGreyColor">
                                {count} {count === 1 ? 'payment' : 'payments'}
                            </Tag>
                        </Flex>
                    )}
                </Flex>

                <div className="pt-4">
                    <GenericTable
                        columns={columns}
                        dataSource={tableData}
                        loading={isLoading}
                        rowKey="paymentRefId"
                        locale={{
                            emptyText: (
                                <Empty
                                    image={Empty.PRESENTED_IMAGE_SIMPLE}
                                    description="No physical card payments match this filter."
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
                </div>
            </div>

            <PurchaseDetailDrawer row={detailRow} onClose={() => setDetailRow(null)} />

            <Modal
                open={action !== null}
                onCancel={() => setAction(null)}
                onOk={runAction}
                okText={action ? ACTION_OK_TEXT[action.kind] : undefined}
                okButtonProps={{ danger: action?.kind !== 'retry', loading: isSubmitting }}
                title={action ? ACTION_TITLE[action.kind] : undefined}
                width={action?.kind === 'retry' ? 560 : 520}
                destroyOnHidden
            >
                <Flex vertical gap={12}>
                    <Typography.Text>
                        {actionRow?.corporateName || `Corporate #${actionRow?.corporateId ?? '-'}`} ·{' '}
                        <span className="font-mono text-xs">{actionRow?.paymentRefId}</span> · ₹
                        {formatNumberWithLocalString(Number(actionRow?.amount || 0))}
                    </Typography.Text>

                    {action?.kind === 'retry' && (
                        <>
                            <Typography.Text className="text-sm text-textBody">
                                This replays the purchase against Corporate Cards. It is only offered
                                because the issuer provably never produced a card for this payment.
                            </Typography.Text>

                            {!actionRow?.hasShippingAddress && !isEditingAddress && (
                                <Alert
                                    type="warning"
                                    showIcon
                                    message="No delivery address was recorded for this payment"
                                    description="The card cannot be ordered without one. Add the address below."
                                />
                            )}

                            {!isEditingAddress && actionRow?.hasShippingAddress && (
                                <Flex
                                    vertical
                                    gap={4}
                                    className="rounded-xl border border-borderCard bg-bgLightGray p-3"
                                >
                                    <Typography.Text className="text-xs font-medium uppercase text-textGreyLight">
                                        Delivery address
                                    </Typography.Text>
                                    {addressLines(actionRow.shipping).map(line => (
                                        <Typography.Text key={line} className="text-sm text-textBody">
                                            {line}
                                        </Typography.Text>
                                    ))}
                                    <Button
                                        type="link"
                                        size="small"
                                        className="self-start !px-0"
                                        onClick={() => setIsEditingAddress(true)}
                                    >
                                        Change address
                                    </Button>
                                </Flex>
                            )}

                            {isEditingAddress && (
                                <Form
                                    form={form}
                                    layout="vertical"
                                    requiredMark={false}
                                    initialValues={{
                                        addressLine1: actionRow?.shipping?.addressLine1 ?? '',
                                        addressLine2: actionRow?.shipping?.addressLine2 ?? '',
                                        city: actionRow?.shipping?.city ?? '',
                                        state: actionRow?.shipping?.state ?? '',
                                        pinCode: actionRow?.shipping?.pinCode ?? '',
                                    }}
                                >
                                    <Flex vertical gap={12}>
                                        <Form.Item
                                            name="addressLine1"
                                            label="Address Line 1"
                                            required
                                            rules={[
                                                {
                                                    required: true,
                                                    message: 'Please enter the address line 1',
                                                },
                                                {
                                                    pattern: addressLineRegex,
                                                    message: 'Enter a valid address',
                                                },
                                            ]}
                                            className="!mb-0"
                                        >
                                            <Input placeholder="Enter" maxLength={100} />
                                        </Form.Item>

                                        <Form.Item
                                            name="addressLine2"
                                            label="Address Line 2 (Optional)"
                                            rules={[
                                                {
                                                    validator: (_, value) =>
                                                        !value || addressLineRegex.test(value)
                                                            ? Promise.resolve()
                                                            : Promise.reject(
                                                                  new Error('Enter a valid address')
                                                              ),
                                                },
                                            ]}
                                            className="!mb-0"
                                        >
                                            <Input placeholder="Enter" maxLength={100} />
                                        </Form.Item>

                                        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                                            <Form.Item
                                                name="city"
                                                label="City"
                                                required
                                                rules={[
                                                    {
                                                        required: true,
                                                        message: 'Please enter the city',
                                                    },
                                                ]}
                                                className="!mb-0"
                                            >
                                                <Input placeholder="Enter" maxLength={50} />
                                            </Form.Item>
                                            <Form.Item
                                                name="state"
                                                label="State"
                                                required
                                                rules={[
                                                    {
                                                        required: true,
                                                        message: 'Please select the state',
                                                    },
                                                ]}
                                                className="!mb-0"
                                            >
                                                <Select
                                                    showSearch
                                                    allowClear
                                                    optionFilterProp="label"
                                                    placeholder="Select"
                                                    options={stateOptions}
                                                    className="w-full"
                                                />
                                            </Form.Item>
                                        </div>

                                        <Form.Item
                                            name="pinCode"
                                            label="PIN Code"
                                            required
                                            rules={[
                                                {
                                                    required: true,
                                                    message: 'Please enter the PIN code',
                                                },
                                                {
                                                    pattern: /^\d{6}$/,
                                                    message: 'Enter a valid 6-digit PIN code',
                                                },
                                            ]}
                                            className="!mb-0 sm:w-1/2"
                                        >
                                            <Input
                                                inputMode="numeric"
                                                maxLength={6}
                                                placeholder="Enter"
                                                onChange={event =>
                                                    form.setFieldValue(
                                                        'pinCode',
                                                        onlyDigits(event.target.value)
                                                    )
                                                }
                                            />
                                        </Form.Item>
                                    </Flex>
                                </Form>
                            )}
                        </>
                    )}

                    {action?.kind === 'refund' && (
                        <Flex vertical gap={12} className="pb-6">
                            <Alert
                                type="warning"
                                showIcon
                                message="This sends a real refund to the payment gateway"
                                description="The full amount goes back to the payer. It cannot be undone from here, and the
                                    status settles once the gateway's refund webhook confirms it."
                            />
                            <Input.TextArea
                                rows={3}
                                maxLength={500}
                                showCount
                                placeholder="Why is this being refunded?"
                                value={note}
                                onChange={event => setNote(event.target.value)}
                            />
                        </Flex>
                    )}
                </Flex>
            </Modal>
        </Flex>
    );
};

export default CorporateCardPhysicalPurchases;
