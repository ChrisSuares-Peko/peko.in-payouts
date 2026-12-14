import { InfoCircleOutlined } from '@ant-design/icons';
import { Typography } from 'antd';

const { Text } = Typography;

/** In the terminate form of a card that holds UPI: terminating takes the card out of the UPI wallet too. */
const TerminateUpiNotice = () => (
    <div className="flex items-start gap-2 rounded-xl border border-errorTextRed/30 bg-bgLightPink px-3 py-2">
        <InfoCircleOutlined className="mt-0.5 text-errorTextRed" />
        <Text className="text-sm text-textBody">
            UPI is set up on this card. Terminating it also removes UPI, and you can then turn on
            UPI for another of this cardholder&apos;s cards.
        </Text>
    </div>
);

export default TerminateUpiNotice;
