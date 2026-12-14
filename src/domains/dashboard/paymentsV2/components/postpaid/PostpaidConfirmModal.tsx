import { Button, Descriptions, Flex, Modal, Typography } from 'antd';
import dayjs from 'dayjs';

import { MODAL_BODY_STYLES } from '@components/molecular/postpaidUi';

import PostpaidImpactPanel from './PostpaidImpactPanel';
import Note from '../../../postpaid/components/common/Note';
import { PostpaidEligibility } from '../../../postpaid/types';
import { formatMoney } from '../../../postpaid/utils/applicationMeta';
import { billMonthName, settlementLine } from '../../utils/postpaidCheckout';

type PostpaidConfirmModalProps = {
    open: boolean;
    eligibility: PostpaidEligibility | null;
    payable: number;
    serviceLabel: string;
    platformFee?: string;
    note?: string;
    isPaying: boolean;
    onCancel: () => void;
    onConfirm: () => void;
};

const PostpaidConfirmModal = ({
    open,
    eligibility,
    payable,
    serviceLabel,
    platformFee,
    note,
    isPaying,
    onCancel,
    onConfirm,
}: PostpaidConfirmModalProps) => {
    if (!eligibility) return null;
    const month = billMonthName(eligibility);
    return (
        <Modal
            centered
            styles={MODAL_BODY_STYLES}
            open={open}
            title="Confirm Postpaid payment"
            className="rounded-2xl"
            onCancel={isPaying ? undefined : onCancel}
            maskClosable={!isPaying}
            footer={
                <Flex justify="end" gap={8}>
                    <Button onClick={onCancel} disabled={isPaying}>
                        Cancel
                    </Button>
                    <Button type="primary" loading={isPaying} onClick={onConfirm}>
                        Confirm and pay
                    </Button>
                </Flex>
            }
        >
            <Flex vertical gap={16} className="pt-2">
                <Note message="Peko pays this bill for you">
                    <Typography.Text className="text-sm text-textBody">
                        You pay it with your {month} bill.
                    </Typography.Text>
                </Note>
                <Flex vertical gap={8}>
                    <Typography.Text className="font-medium text-textHeadings">
                        Transaction details
                    </Typography.Text>
                    <Descriptions bordered size="small" column={1} className="rounded-xl">
                        <Descriptions.Item label="Service">{serviceLabel}</Descriptions.Item>
                        <Descriptions.Item label="Amount">{formatMoney(payable)}</Descriptions.Item>
                        {platformFee && (
                            <Descriptions.Item label="Includes platform fee">
                                {platformFee}
                            </Descriptions.Item>
                        )}
                        <Descriptions.Item label="Date">
                            {dayjs().format('DD MMM YYYY')}
                        </Descriptions.Item>
                    </Descriptions>
                </Flex>
                <Flex vertical gap={8}>
                    <Typography.Text className="font-medium text-textHeadings">
                        Postpaid balance impact
                    </Typography.Text>
                    <PostpaidImpactPanel
                        eligibility={eligibility}
                        payable={payable}
                        withAvailable
                    />
                </Flex>
                <Typography.Text className="text-xs text-textGreyLight">
                    {settlementLine(eligibility)}
                </Typography.Text>
                {note && (
                    <Typography.Text className="text-xs text-textGreyLight">{note}</Typography.Text>
                )}
            </Flex>
        </Modal>
    );
};

export default PostpaidConfirmModal;
