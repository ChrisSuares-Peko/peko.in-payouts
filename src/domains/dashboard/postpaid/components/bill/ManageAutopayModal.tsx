import { Button, Flex, Modal, Switch, Typography } from 'antd';

import { MODAL_BODY_STYLES } from '@components/molecular/postpaidUi';

import { BillPaymentMethod, SavedCard } from '../../types';
import { PAYMENT_METHOD_LABELS } from '../../utils/applicationMeta';
import { cardLabel } from '../../utils/paymentMeta';
import Note from '../common/Note';

type ManageAutopayModalProps = {
    open: boolean;
    autopayEnabled: boolean;
    autopayCard: SavedCard | null;
    allowedMethods: BillPaymentMethod[];
    isBusy: boolean;
    onCancel: () => void;
    onToggle: (enabled: boolean) => void;
    onStartMandate: () => void;
};

const ManageAutopayModal = ({
    open,
    autopayEnabled,
    autopayCard,
    allowedMethods,
    isBusy,
    onCancel,
    onToggle,
    onStartMandate,
}: ManageAutopayModalProps) => {
    const canAutopay = allowedMethods.includes('autopay');
    const canBank = allowedMethods.includes('bankTransfer');
    return (
        <Modal
            centered
            styles={MODAL_BODY_STYLES}
            open={open}
            onCancel={onCancel}
            title="How you pay your bills"
            width={520}
            destroyOnHidden
            footer={
                <Flex justify="end">
                    <Button onClick={onCancel}>Close</Button>
                </Flex>
            }
        >
            <Flex vertical gap={16} className="pt-2">
                <Flex justify="space-between" align="center" gap={12}>
                    <Flex vertical gap={2}>
                        <Typography.Text className="font-medium text-textHeadings">
                            {PAYMENT_METHOD_LABELS.autopay}
                        </Typography.Text>
                        <Typography.Text className="text-sm text-textBody">
                            We charge each bill on its due date. Off means you pay by bank transfer
                            and submit the reference.
                        </Typography.Text>
                    </Flex>
                    <Switch
                        aria-label="Autopay"
                        checked={autopayEnabled}
                        disabled={isBusy || !canAutopay || (!canBank && autopayEnabled)}
                        onChange={onToggle}
                    />
                </Flex>
                {autopayEnabled &&
                    (autopayCard ? (
                        <Note
                            tone="success"
                            message={`Autopay charges ${cardLabel(autopayCard)}.`}
                        />
                    ) : (
                        <Note
                            tone="warning"
                            message="No card mandate yet"
                            action={
                                <Button
                                    size="small"
                                    type="primary"
                                    loading={isBusy}
                                    onClick={onStartMandate}
                                >
                                    Set up mandate
                                </Button>
                            }
                        >
                            <Typography.Text className="text-sm text-textBody">
                                Set up the mandate once. Until then nothing is charged and the bill
                                stays open.
                            </Typography.Text>
                        </Note>
                    ))}
                {!canAutopay && (
                    <Typography.Text className="text-sm text-textBody">
                        Autopay is not offered on this account right now.
                    </Typography.Text>
                )}
            </Flex>
        </Modal>
    );
};

export default ManageAutopayModal;
