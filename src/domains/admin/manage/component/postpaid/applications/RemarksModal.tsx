import { useEffect, useState } from 'react';

import { Alert, Button, Flex, Input, Modal, Typography } from 'antd';

import { MODAL_BODY_STYLES } from '@components/molecular/postpaidUi';

import { REMARKS_MAX } from './statusMeta';

type RemarksModalProps = {
    open: boolean;
    title: string;
    description: string;
    warning?: string;
    label: string;
    placeholder: string;
    confirmLabel: string;
    maxLength?: number;
    isBusy: boolean;
    onCancel: () => void;
    onConfirm: (remarks: string) => void;
};

const RemarksModal = ({
    open,
    title,
    description,
    warning,
    label,
    placeholder,
    confirmLabel,
    maxLength = REMARKS_MAX,
    isBusy,
    onCancel,
    onConfirm,
}: RemarksModalProps) => {
    const [remarks, setRemarks] = useState('');

    useEffect(() => {
        if (open) setRemarks('');
    }, [open]);

    const trimmed = remarks.trim();

    return (
        <Modal
            centered
            styles={MODAL_BODY_STYLES}
            open={open}
            onCancel={onCancel}
            title={title}
            width={520}
            destroyOnHidden
            footer={
                <Flex justify="end" gap={8}>
                    <Button onClick={onCancel} disabled={isBusy}>
                        Cancel
                    </Button>
                    <Button
                        type="primary"
                        danger
                        loading={isBusy}
                        disabled={!trimmed}
                        onClick={() => onConfirm(trimmed)}
                    >
                        {confirmLabel}
                    </Button>
                </Flex>
            }
        >
            <Flex vertical gap={12} className="pt-2">
                {warning && (
                    <Alert type="warning" showIcon className="rounded-xl" message={warning} />
                )}
                <Typography.Text className="text-sm text-textBody">{description}</Typography.Text>
                <Flex vertical gap={6}>
                    <Typography.Text className="text-sm text-textBody">{label}</Typography.Text>
                    <Input.TextArea
                        rows={4}
                        maxLength={maxLength}
                        showCount
                        value={remarks}
                        placeholder={placeholder}
                        onChange={event => setRemarks(event.target.value)}
                    />
                </Flex>
            </Flex>
        </Modal>
    );
};

export default RemarksModal;
