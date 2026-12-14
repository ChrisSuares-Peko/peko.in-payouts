import { useState } from 'react';

import { DownloadOutlined } from '@ant-design/icons';
import { Button, Descriptions, Drawer, Flex, Skeleton, Typography } from 'antd';
import { ColumnsType } from 'antd/es/table';

import GenericTable from '@components/atomic/GenericTable';
import { faqHint, withFaqTitles } from '@src/domains/admin/accounting/faq/FaqHint';
import { useAppDispatch, useAppSelector } from '@src/hooks/store';
import { showToast } from '@src/slices/apiSlice';

import { POSTPAID_BILL_LABELS, moneyOf, postpaidBillPill } from './postpaidColumns';
import { downloadPostpaidBill } from '../../../api/subscriberPostpaid';
import { usePostpaidBill } from '../../../hooks/useSubscriberPostpaid';
import { PostpaidBillLine, PostpaidBillPayment } from '../../../types/subscriberPostpaid';
import StatusPill from '../../common/StatusPill';
import { amountCell, formatDate } from '../vendorColumns';

const FAQ_TAB = 'Postpaid Bill';
const L = POSTPAID_BILL_LABELS;

const labelOf = (label: string) => (
    <span>
        {label}
        {faqHint('Subscribers', FAQ_TAB, label)}
    </span>
);

const lineColumns: ColumnsType<PostpaidBillLine> = [
    { title: L.date, key: 'createdAt', width: 120, render: (_, row) => formatDate(row.createdAt) },
    {
        title: L.description,
        key: 'description',
        render: (_, row) => row.description || row.serviceLabel || row.type,
    },
    { title: L.type, key: 'type', width: 110, render: (_, row) => row.type },
    {
        title: L.amount,
        key: 'amount',
        width: 130,
        align: 'right',
        render: (_, row) => amountCell(moneyOf(row.amount)),
    },
];

const paymentColumns: ColumnsType<PostpaidBillPayment & { key: string }> = [
    { title: L.date, key: 'date', width: 120, render: (_, row) => formatDate(row.date) },
    {
        title: L.amount,
        key: 'amount',
        align: 'right',
        render: (_, row) => amountCell(moneyOf(row.amount)),
    },
];

type PostpaidBillDrawerProps = {
    credentialId: string;
    subscriberName: string;
    billMonth: string | null;
    onClose: () => void;
};

const PostpaidBillDrawer = ({
    credentialId,
    subscriberName,
    billMonth,
    onClose,
}: PostpaidBillDrawerProps) => {
    const dispatch = useAppDispatch();
    const { role, id } = useAppSelector(state => state.reducer.auth);
    const { statement, isLoading } = usePostpaidBill(credentialId, billMonth);
    const [downloading, setDownloading] = useState(false);

    const downloadPdf = async () => {
        if (!billMonth) return;
        setDownloading(true);
        const blob = await downloadPostpaidBill({
            userId: id,
            userType: role,
            credentialId,
            billMonth,
        });
        setDownloading(false);
        if (!blob) {
            dispatch(showToast({ description: 'Could not download the bill', variant: 'error' }));
            return;
        }
        const url = URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href = url;
        link.download = `${subscriberName} Postpaid bill ${billMonth}.pdf`;
        link.click();
        setTimeout(() => URL.revokeObjectURL(url), 10000);
    };

    const bill = statement ? statement.bill : null;

    return (
        <Drawer
            open={Boolean(billMonth)}
            onClose={onClose}
            width={680}
            title={billMonth ? `Postpaid bill ${billMonth}` : ''}
            extra={
                <Button
                    icon={<DownloadOutlined />}
                    loading={downloading}
                    disabled={!statement}
                    onClick={downloadPdf}
                >
                    Download PDF
                </Button>
            }
        >
            {isLoading || !statement || !bill ? (
                <Skeleton active paragraph={{ rows: 8 }} />
            ) : (
                <Flex vertical gap={20}>
                    <Descriptions
                        bordered
                        size="small"
                        column={2}
                        items={[
                            {
                                key: 'period',
                                label: labelOf(L.period),
                                children: `${formatDate(bill.periodStart)} – ${formatDate(bill.periodEnd)}`,
                            },
                            {
                                key: 'dueDate',
                                label: labelOf(L.dueDate),
                                children: formatDate(bill.dueDate),
                            },
                            {
                                key: 'status',
                                label: labelOf(L.status),
                                children: <StatusPill {...postpaidBillPill(bill.status)} />,
                            },
                            {
                                key: 'newCharges',
                                label: labelOf(L.newCharges),
                                children: amountCell(moneyOf(statement.summary.newCharges)),
                            },
                            {
                                key: 'lateFee',
                                label: labelOf(L.lateFee),
                                children: amountCell(moneyOf(statement.lateFee)),
                            },
                            {
                                key: 'creditApplied',
                                label: labelOf(L.creditApplied),
                                children: amountCell(moneyOf(statement.summary.creditApplied)),
                            },
                            {
                                key: 'total',
                                label: labelOf(L.total),
                                children: amountCell(moneyOf(bill.totalAmount)),
                            },
                            {
                                key: 'paid',
                                label: labelOf(L.paid),
                                children: amountCell(moneyOf(bill.paidAmount)),
                            },
                            {
                                key: 'balanceDue',
                                label: labelOf(L.balanceDue),
                                children: amountCell(moneyOf(bill.amountDue)),
                            },
                        ]}
                    />
                    <Typography.Text strong>Charges on this bill</Typography.Text>
                    <GenericTable
                        rowKey="id"
                        columns={withFaqTitles(lineColumns, 'Subscribers', FAQ_TAB)}
                        dataSource={statement.transactions}
                        pagination={false}
                        locale={{ emptyText: 'No charges on this bill.' }}
                    />
                    <Typography.Text strong>Payments received</Typography.Text>
                    <GenericTable
                        rowKey="key"
                        columns={withFaqTitles(paymentColumns, 'Subscribers', FAQ_TAB)}
                        dataSource={statement.summary.paymentsReceived.map((payment, index) => ({
                            ...payment,
                            key: `${payment.date}:${index}`,
                        }))}
                        pagination={false}
                        locale={{ emptyText: 'No payment has been set against this bill yet.' }}
                    />
                </Flex>
            )}
        </Drawer>
    );
};

export default PostpaidBillDrawer;
