import { UndoOutlined } from '@ant-design/icons';
import { Alert, Button } from 'antd';

import { CANCEL_REASON_LABELS } from '../../constants/cancelInvoice';
import { formatDateAndTime } from '../../utils/helperFunctions';

interface CancelledBannerProps {
    documentLabel: 'Invoice' | 'Credit note';
    cancelReason?: string | null;
    cancelRemark?: string | null;
    // Falls back to updatedAt for documents cancelled before the cancel date was recorded.
    cancelledAt?: string | null;
    onRestore?: () => void;
    isRestoring?: boolean;
}

// Shown on a cancelled invoice / credit note: when and why it was cancelled, plus Restore
// (invoices only — a cancelled credit note is final).
const CancelledBanner = ({
    documentLabel,
    cancelReason,
    cancelRemark,
    cancelledAt,
    onRestore,
    isRestoring,
}: CancelledBannerProps) => {
    const details = [
        cancelledAt ? `Cancelled on ${formatDateAndTime(cancelledAt)}` : null,
        cancelReason ? `Reason: ${CANCEL_REASON_LABELS[cancelReason] ?? cancelReason}` : null,
        cancelRemark || null,
    ].filter(Boolean);

    return (
        <Alert
            type="error"
            showIcon
            className="rounded-xl"
            message={`This ${documentLabel.toLowerCase()} is cancelled`}
            description={details.length ? details.join(' · ') : undefined}
            action={
                onRestore && (
                    <Button
                        size="small"
                        icon={<UndoOutlined />}
                        loading={isRestoring}
                        onClick={onRestore}
                    >
                        Restore
                    </Button>
                )
            }
        />
    );
};

export default CancelledBanner;
