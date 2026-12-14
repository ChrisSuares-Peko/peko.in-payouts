import React, { useMemo } from 'react';

import { StopOutlined } from '@ant-design/icons';
import { Badge, Button } from 'antd';
import { useNavigate } from 'react-router-dom';

import { paths } from '@src/routes/paths';

import emptyWalletImg from '../assets/icons/empty-wallet.svg';
import moneySendImg from '../assets/icons/money-send.svg';
import statusUpImg from '../assets/icons/status-up.svg';
import DocumentList from '../components/shared/DocumentList';
import { useCancelledInvoiceCount } from '../hooks/cancelledInvoices/useCancelledInvoices';
import useDocumentStats from '../hooks/documents/useDocumentStats';
import { StatCardItem } from '../types';
import { DocumentRow } from '../types/documents';
import { formatAmount } from '../utils/helperFunctions';
import getInvoiceColumns from '../utils/table_column/invoiceColumns';

const Invoice: React.FC = () => {
    const navigate = useNavigate();
    const {
        stats: rawStats,
        isLoading: statsLoading,
        refetch: refetchStats,
    } = useDocumentStats('INVOICE');
    const { cancelledCount, refetchCancelledCount } = useCancelledInvoiceCount();

    const stats = useMemo<StatCardItem[]>(
        () => [
            {
                id: 'total',
                value: String(rawStats?.totalInvoices || 0),
                label: 'Total Invoices',
                bgColor: '#F7F6FF',
                icon: statusUpImg,
            },
            {
                id: 'paid',
                value: formatAmount(rawStats?.totalReceived || 0),
                label: 'Total Paid',
                bgColor: '#E8F5F5',
                icon: emptyWalletImg,
            },
            {
                id: 'due',
                value: formatAmount(rawStats?.outstandingAmount || 0),
                label: 'Total Due Amount',
                bgColor: '#F4FBEE',
                icon: moneySendImg,
            },
        ],
        [rawStats]
    );

    const handleView = (id: string) => {
        navigate(`${paths.sales.invoicedetails.replace(':id', id)}`);
    };

    return (
        <DocumentList
            documentType="INVOICE"
            pageTitle="Invoices"
            createLabel="Create Invoice"
            onCreateClick={() => navigate(paths.sales.createInvoice)}
            stats={stats}
            statsLoading={statsLoading}
            listTitle="Invoice List"
            searchPlaceholder="Search Invoice..."
            headerActions={
                <Badge count={cancelledCount} size="small" overflowCount={99}>
                    <Button
                        icon={<StopOutlined />}
                        className="h-9 w-full sm:w-auto px-4 font-medium text-sm rounded-lg"
                        onClick={() => navigate(paths.sales.cancelledInvoices)}
                    >
                        Cancelled Invoices
                    </Button>
                </Badge>
            }
            onDataChanged={() => {
                refetchStats();
                refetchCancelledCount();
            }}
            onViewDocument={handleView}
            columns={({ onCancel, onMarkAsPaid }, statusFilter) =>
                getInvoiceColumns(
                    {
                        onView: handleView,
                        onEdit: (row: DocumentRow) =>
                            navigate(paths.sales.editInvoice.replace(':id', row.id)),
                        onCancel,
                        onMarkAsPaid,
                        onDuplicate: (row: DocumentRow) =>
                            navigate(`${paths.sales.createInvoice}?duplicateFrom=${row.id}`),
                        // Opens the invoice on its Reminders section.
                        onSendReminder: (row: DocumentRow) =>
                            navigate(
                                `${paths.sales.invoicedetails.replace(':id', row.id)}#reminders`
                            ),
                    },
                    statusFilter
                )
            }
        />
    );
};

export default Invoice;
