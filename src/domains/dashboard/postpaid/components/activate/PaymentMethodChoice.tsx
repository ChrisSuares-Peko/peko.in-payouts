import { BankOutlined, CreditCardOutlined } from '@ant-design/icons';
import { Flex, Radio, Typography } from 'antd';

import { Note, SectionCard } from '@components/molecular/postpaidUi';

import { BillPaymentMethod } from '../../types';
import { PAYMENT_METHOD_LABELS } from '../../utils/applicationMeta';

type PaymentMethodChoiceProps = {
    methods: BillPaymentMethod[];
    paymentDays: number;
    value: BillPaymentMethod | null;
    onChange: (value: BillPaymentMethod) => void;
};

const NOTES: Record<BillPaymentMethod, (days: number) => string> = {
    autopay: () =>
        'On each bill’s due date we charge it to a card mandate. You set the mandate up right after activation.',
    bankTransfer: days =>
        `Transfer the bill amount within ${days} days of each bill and share the payment reference. We confirm it and close the bill.`,
};

const SUBLABELS: Record<BillPaymentMethod, string> = {
    autopay: 'Charged automatically on the due date',
    bankTransfer: 'You transfer and share the reference',
};

const ICONS: Record<BillPaymentMethod, JSX.Element> = {
    autopay: <CreditCardOutlined />,
    bankTransfer: <BankOutlined />,
};

const PaymentMethodChoice = ({
    methods,
    paymentDays,
    value,
    onChange,
}: PaymentMethodChoiceProps) => (
    <SectionCard title="How you will pay your bills" gap={12}>
        <Radio.Group
            value={value}
            onChange={event => onChange(event.target.value as BillPaymentMethod)}
            className="w-full"
        >
            <Flex vertical gap={12}>
                {methods.map(method => {
                    const selected = value === method;
                    return (
                        <Radio
                            key={method}
                            value={method}
                            className={`m-0 w-full rounded-xl border px-4 py-3 ${
                                selected
                                    ? 'border-brandColor bg-noteDangerBg'
                                    : 'border-neutralGray500 bg-white'
                            }`}
                        >
                            <Flex align="center" gap={12}>
                                <Flex
                                    align="center"
                                    justify="center"
                                    className="size-10 shrink-0 rounded-lg bg-noteInfoBg text-lg text-statusInfoText"
                                >
                                    {ICONS[method]}
                                </Flex>
                                <Flex vertical>
                                    <Typography.Text className="font-semibold text-ink">
                                        {PAYMENT_METHOD_LABELS[method]}
                                    </Typography.Text>
                                    <Typography.Text className="text-sm leading-[22px] text-inkMuted">
                                        {SUBLABELS[method]}
                                    </Typography.Text>
                                </Flex>
                            </Flex>
                        </Radio>
                    );
                })}
            </Flex>
        </Radio.Group>
        {value && <Note message={`${NOTES[value](paymentDays)} You can change it any time.`} />}
    </SectionCard>
);

export default PaymentMethodChoice;
