import { Alert, Descriptions, Flex, Tag, Typography } from 'antd';

import DrawerModal from '@components/atomic/DrawerModal';
import { formatCompleteDate } from '@utils/dateFormat';
import { formatNumberWithLocalString } from '@utils/priceFormat';

import { STATE_META, VENDOR_CALL_META, failureText } from './statusMeta';
import { PhysicalPurchaseRow } from '../../types/corporateCardPhysicalPurchases';

interface Props {
    row: PhysicalPurchaseRow | null;
    onClose: () => void;
}

const dash = (value: string | number | null | undefined) =>
    value === null || value === undefined || value === '' ? '-' : String(value);

const addressText = (row: PhysicalPurchaseRow) => {
    if (!row.hasShippingAddress) return null;
    const street = [row.shipping?.addressLine1, row.shipping?.addressLine2].filter(Boolean).join(', ');
    const locality = [row.shipping?.city, row.shipping?.state].filter(Boolean).join(', ');
    return [street, [locality, row.shipping?.pinCode].filter(Boolean).join(' - ')]
        .filter(Boolean)
        .join('\n');
};

const PurchaseDetailDrawer = ({ row, onClose }: Props) => {
    if (!row) return null;

    const meta = STATE_META[row.state];
    const vendor = row.vendorCall ? VENDOR_CALL_META[row.vendorCall] : null;

    return (
        <DrawerModal open={row !== null} handleCancel={onClose} modalTitle="Purchase detail" width={520}>
            <Flex vertical gap={16}>
                <Flex align="center" gap={10}>
                    <Tag
                        className="rounded-full border-0 px-3 py-0.5 text-xs font-medium"
                        style={{ color: meta.color, backgroundColor: meta.bg }}
                    >
                        {meta.label}
                    </Tag>
                    {row.legacy && (
                        <Tag className="rounded-full border-0 bg-bgLightGray px-3 py-0.5 text-xs text-textGreyColor">
                            Recorded before failure tracking
                        </Tag>
                    )}
                </Flex>

                {row.blockedReason && (
                    <Alert
                        type={row.needsReconcile || row.unverified ? 'warning' : 'info'}
                        showIcon
                        message={row.blockedReason}
                    />
                )}

                {vendor && (
                    <Alert type="info" showIcon message={vendor.label} description={vendor.help} />
                )}

                <Descriptions column={1} size="small" bordered labelStyle={{ width: 170 }}>
                    <Descriptions.Item label="Payment reference">
                        <Typography.Text copyable className="font-mono text-xs">
                            {row.paymentRefId}
                        </Typography.Text>
                    </Descriptions.Item>
                    <Descriptions.Item label="Corporate">
                        {row.corporateName || dash(row.corporateId)}
                    </Descriptions.Item>
                    <Descriptions.Item label="Paid on">
                        {row.transactionDate ? formatCompleteDate(new Date(row.transactionDate)) : '-'}
                    </Descriptions.Item>
                    <Descriptions.Item label="Amount paid">
                        ₹{formatNumberWithLocalString(Number(row.amount || 0))}
                    </Descriptions.Item>
                    <Descriptions.Item label="Cards">{dash(row.quantity)}</Descriptions.Item>
                    <Descriptions.Item label="Payment mode">{dash(row.paymentMode)}</Descriptions.Item>
                    <Descriptions.Item label="Payment status">{dash(row.paymentStatus)}</Descriptions.Item>
                </Descriptions>

                <Typography.Text className="text-sm font-semibold text-textHeadings">
                    Fulfilment
                </Typography.Text>
                <Descriptions column={1} size="small" bordered labelStyle={{ width: 170 }}>
                    <Descriptions.Item label="Failure reason">
                        {failureText(row) || '-'}
                    </Descriptions.Item>
                    <Descriptions.Item label="Reason code">{dash(row.failureReason)}</Descriptions.Item>
                    <Descriptions.Item label="Source card">
                        {dash(row.sourceCardIssuanceId)}
                    </Descriptions.Item>
                    <Descriptions.Item label="Card issuance">
                        {dash(row.cardIssuanceId)}
                    </Descriptions.Item>
                    <Descriptions.Item label="Card status">{dash(row.cardStatus)}</Descriptions.Item>
                    <Descriptions.Item label="Card ending">
                        {row.cardLast4 ? `•••• ${row.cardLast4}` : '-'}
                    </Descriptions.Item>
                    <Descriptions.Item label="Card request">{dash(row.cardRequestId)}</Descriptions.Item>
                    <Descriptions.Item label="Delivery address">
                        {addressText(row) ? (
                            <Typography.Text className="whitespace-pre-line text-sm">
                                {addressText(row)}
                            </Typography.Text>
                        ) : (
                            <Typography.Text className="text-sm text-errorTextRed">
                                Not recorded
                            </Typography.Text>
                        )}
                    </Descriptions.Item>
                    <Descriptions.Item label="Attempts">{dash(row.attempts)}</Descriptions.Item>
                    <Descriptions.Item label="Last attempt">
                        {row.lastAttemptAt ? formatCompleteDate(new Date(row.lastAttemptAt)) : '-'}
                    </Descriptions.Item>
                    <Descriptions.Item label="Reconcile attempts">
                        {dash(row.reconcileAttempts)}
                    </Descriptions.Item>
                    <Descriptions.Item label="Reconcile outcome">
                        {dash(row.reconcileOutcome)}
                    </Descriptions.Item>
                    <Descriptions.Item label="Reconcile error">
                        {dash(row.reconcileLastError)}
                    </Descriptions.Item>
                </Descriptions>

                {row.refund?.status && (
                    <>
                        <Typography.Text className="text-sm font-semibold text-textHeadings">
                            Refund
                        </Typography.Text>
                        <Descriptions column={1} size="small" bordered labelStyle={{ width: 170 }}>
                            <Descriptions.Item label="Gateway status">
                                {dash(row.refund.status)}
                            </Descriptions.Item>
                            <Descriptions.Item label="Amount">
                                {row.refund.amount
                                    ? `₹${formatNumberWithLocalString(Number(row.refund.amount))}`
                                    : '-'}
                            </Descriptions.Item>
                            <Descriptions.Item label="Reference">
                                {dash(row.refund.reference)}
                            </Descriptions.Item>
                            <Descriptions.Item label="Requested">
                                {row.refund.requestedAt
                                    ? formatCompleteDate(new Date(row.refund.requestedAt))
                                    : '-'}
                            </Descriptions.Item>
                            <Descriptions.Item label="Requested by">
                                {dash(row.refund.requestedByCredentialId)}
                            </Descriptions.Item>
                            <Descriptions.Item label="Note">{dash(row.refund.note)}</Descriptions.Item>
                        </Descriptions>
                    </>
                )}
            </Flex>
        </DrawerModal>
    );
};

export default PurchaseDetailDrawer;
