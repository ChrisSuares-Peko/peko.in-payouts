import { PaperClipOutlined } from '@ant-design/icons';
import { Button, Empty, Flex, Image, Skeleton, Typography } from 'antd';

import { PaymentProof } from '../../../hooks/postpaid/usePaymentDetail';
import { PostpaidPaymentDetail } from '../../../types/postpaid/payments';

const { Text } = Typography;

type PaymentProofPaneProps = {
    detail: PostpaidPaymentDetail;
    proof: PaymentProof | null;
    isLoading: boolean;
};

const proofName = (detail: PostpaidPaymentDetail, proof: PaymentProof | null) =>
    `transfer-${detail.reference ?? detail.id}.${proof?.extension || 'file'}`;

const PaymentProofPane = ({ detail, proof, isLoading }: PaymentProofPaneProps) => {
    if (!detail.hasProof) {
        return (
            <Flex
                align="center"
                justify="center"
                className="h-full min-h-[280px] rounded-xl bg-bgLightGray"
            >
                <Empty
                    image={Empty.PRESENTED_IMAGE_SIMPLE}
                    description="The corporate did not attach a proof file."
                />
            </Flex>
        );
    }
    if (!proof) {
        return isLoading ? (
            <Skeleton.Image active className="!h-[280px] !w-full" />
        ) : (
            <Flex
                align="center"
                justify="center"
                className="h-full min-h-[280px] rounded-xl bg-bgLightGray"
            >
                <Empty
                    image={Empty.PRESENTED_IMAGE_SIMPLE}
                    description="The proof file could not be opened."
                />
            </Flex>
        );
    }
    return (
        <Flex vertical gap={8}>
            <Flex justify="space-between" align="center" gap={8}>
                <Flex align="center" gap={6} className="min-w-0">
                    <PaperClipOutlined className="text-muted" />
                    <Text ellipsis className="text-sm text-textBody">
                        {proofName(detail, proof)}
                    </Text>
                </Flex>
                <Button
                    type="link"
                    size="small"
                    className="h-auto p-0"
                    onClick={() => window.open(proof.url, '_blank', 'noopener,noreferrer')}
                >
                    Open
                </Button>
            </Flex>
            <Flex
                align="center"
                justify="center"
                className="overflow-hidden rounded-xl border border-borderCard bg-bgLightGray"
            >
                {proof.mime.startsWith('image/') ? (
                    <Image
                        src={proof.url}
                        alt="Transfer proof"
                        className="max-h-[420px] object-contain"
                    />
                ) : (
                    <iframe
                        title="Transfer proof"
                        src={proof.url}
                        className="h-[420px] w-full border-0"
                    />
                )}
            </Flex>
        </Flex>
    );
};

export default PaymentProofPane;
