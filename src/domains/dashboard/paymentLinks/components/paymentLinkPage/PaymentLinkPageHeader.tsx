import { Button, Flex, Typography } from 'antd';

import whitelabel from '@src/whitelabel';

interface PaymentLinkPageHeaderProps {
    onViewAllPaymentLinks: () => void;
}

const PaymentLinkPageHeader = ({ onViewAllPaymentLinks }: PaymentLinkPageHeaderProps) => (
    <Flex justify="space-between" align="flex-start" wrap="wrap" gap={12}>
        <Flex vertical gap={4}>
            <Typography.Title level={3} className="!mb-0 !font-bold">
                Payment Links
            </Typography.Title>
            <Typography.Text className="text-gray-500">
                Manage payment links, QR codes, and track payment collections
            </Typography.Text>
        </Flex>
        <Button
            type="link"
            onClick={onViewAllPaymentLinks}
            className="!h-auto !p-0 text-sm font-medium"
            style={{ color: whitelabel.colors.primary }}
        >
            View All Payment Links
        </Button>
    </Flex>
);

export default PaymentLinkPageHeader;
