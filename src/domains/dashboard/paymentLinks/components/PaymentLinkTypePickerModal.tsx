import { KeyboardEvent, useState } from 'react';

import { Button, Flex, Modal, Typography } from 'antd';

import { PaymentLinkType, PaymentLinkTypePickerModalProps } from '../types/paymentLinkTypes';
import { paymentLinkTypeOptions } from '../utils/data';

const DEFAULT_TYPE: PaymentLinkType = paymentLinkTypeOptions[0].type;

const PaymentLinkTypePickerModal = ({ open, onClose, onPick }: PaymentLinkTypePickerModalProps) => {
    const [selectedType, setSelectedType] = useState<PaymentLinkType>(DEFAULT_TYPE);

    const handleClose = () => {
        setSelectedType(DEFAULT_TYPE);
        onClose();
    };

    const handleCreate = () => {
        setSelectedType(DEFAULT_TYPE);
        onPick(selectedType);
    };

    const handleOptionKeyDown = (event: KeyboardEvent, type: PaymentLinkType) => {
        if (event.key === 'Enter' || event.key === ' ') {
            event.preventDefault();
            setSelectedType(type);
        }
    };

    return (
        <Modal
            open={open}
            onCancel={handleClose}
            footer={null}
            classNames={{
                body: '!rounded-3xl !p-0',
                content: '!rounded-3xl !p-0',
                wrapper: '!rounded-3xl',
            }}
            width={760}
            style={{ maxWidth: '95vw' }}
            centered
        >
            <Flex vertical gap={20} className="rounded-3xl px-6 py-5 sm:px-7 sm:py-6">
                <Flex vertical gap={4}>
                    <Typography.Title
                        level={4}
                        className="!mb-0 !text-[20px] !font-semibold !leading-[1.25] !text-[#1F2A44]"
                    >
                        Pick a Payment Link Type
                    </Typography.Title>
                    <Typography.Text className="text-[13px] leading-[1.45] text-muted">
                        Choose how you want to collect this payment
                    </Typography.Text>
                </Flex>

                <Flex gap={16} wrap="wrap" role="radiogroup" aria-label="Payment link type">
                    {paymentLinkTypeOptions.map(option => {
                        const isSelected = selectedType === option.type;
                        return (
                            <Flex
                                key={option.type}
                                vertical
                                gap={12}
                                role="radio"
                                aria-checked={isSelected}
                                tabIndex={0}
                                onClick={() => setSelectedType(option.type)}
                                onKeyDown={event => handleOptionKeyDown(event, option.type)}
                                className={`min-w-[260px] flex-1 cursor-pointer rounded-xl border-2 p-3 !shadow-[0px_1.2px_12.4px_1.1px_rgba(0,0,0,0.06)] ${
                                    isSelected ? 'border-brandColor' : 'border-transparent'
                                }`}
                            >
                                <Flex
                                    align="center"
                                    justify="center"
                                    className="h-[50px] w-[50px] rounded-xl bg-brandSurface"
                                >
                                    {option.icon}
                                </Flex>
                                <Typography.Text className="!text-[14px] !font-semibold !text-[#1F2A44]">
                                    {option.title}
                                </Typography.Text>
                                <Typography.Text className="text-[12px] leading-5 text-muted">
                                    {option.description}
                                </Typography.Text>
                            </Flex>
                        );
                    })}
                </Flex>

                <Flex gap={12} className="mt-1">
                    <Button danger size="large" block onClick={handleClose}>
                        Back to Dashboard
                    </Button>
                    <Button type="primary" danger size="large" block onClick={handleCreate}>
                        Create Now
                    </Button>
                </Flex>
            </Flex>
        </Modal>
    );
};

export default PaymentLinkTypePickerModal;
