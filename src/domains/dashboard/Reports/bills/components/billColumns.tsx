import { DownloadOutlined } from '@ant-design/icons';
import { Button } from 'antd';
import { ColumnsType } from 'antd/es/table';

import { formattedDateOnly } from '@utils/dateFormat';
import { formatNumberWithLocalString } from '@utils/priceFormat';

import StatusPill, { PillTone } from '../../accountingExport/components/common/StatusPill';
import { BillEntry, BillKind } from '../types';

const BILL_TONES: Record<BillKind, PillTone> = {
    invoice: 'success',
    platformFeeInvoice: 'neutral',
};

const amountCell = (value: number | null) =>
    value === null ? '—' : `₹ ${formatNumberWithLocalString(value)}`;

export const billColumns = (
    downloadingId: string | null,
    onDownload: (bill: BillEntry) => void
): ColumnsType<BillEntry> => [
    {
        title: 'Date',
        key: 'transactionDate',
        width: 150,
        render: (_, row) => formattedDateOnly(new Date(row.transactionDate)),
    },
    { title: 'Reference', key: 'corporateTxnId', dataIndex: 'corporateTxnId', width: 160 },
    { title: 'Service', key: 'service', width: 190, render: (_, row) => row.service || '—' },
    {
        title: 'Document',
        key: 'label',
        width: 180,
        render: (_, row) => (
            <StatusPill label={row.label} tone={BILL_TONES[row.kind] || 'neutral'} />
        ),
    },
    {
        title: 'Document No.',
        key: 'documentNumber',
        width: 150,
        render: (_, row) => row.documentNumber || '—',
    },
    { title: 'Taxable', key: 'taxable', width: 130, render: (_, row) => amountCell(row.taxable) },
    { title: 'GST', key: 'gst', width: 120, render: (_, row) => amountCell(row.gst) },
    { title: 'Total', key: 'total', width: 130, render: (_, row) => amountCell(row.total) },
    {
        title: 'Action',
        key: 'action',
        width: 130,
        fixed: 'right',
        render: (_, row) => (
            <Button
                type="link"
                icon={<DownloadOutlined />}
                loading={downloadingId === row.id}
                aria-label={`Download ${row.label} for ${row.corporateTxnId}`}
                className="!text-brandColor hover:!text-brandColor"
                onClick={() => onDownload(row)}
            >
                Download
            </Button>
        ),
    },
];
