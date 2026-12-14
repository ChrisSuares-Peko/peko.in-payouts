import { Col, Row } from 'antd';

import TextInput from '@components/atomic/inputs/TextInput';

import LedgerAccountSelect from './LedgerAccountSelect';
import { Help, Label } from './SettingsFieldParts';
import ReviewCard from '../applications/ReviewCard';

type BankAccountCardProps = {
    isDisabled: boolean;
};

const BankAccountCard = ({ isDisabled }: BankAccountCardProps) => (
    <ReviewCard title="Bank transfer account">
        <Row gutter={[16, 0]}>
            <Col xs={24} md={12}>
                <TextInput
                    name="bankAccountName"
                    type="text"
                    label={<Label name="bankAccountName" />}
                    placeholder="Peko Platforms Private Limited"
                    isDisabled={isDisabled}
                    maxLength={100}
                />
            </Col>
            <Col xs={24} md={12}>
                <TextInput
                    name="bankName"
                    type="text"
                    label={<Label name="bankName" />}
                    placeholder="HDFC Bank"
                    isDisabled={isDisabled}
                    maxLength={100}
                />
            </Col>
            <Col xs={24} md={8}>
                <TextInput
                    name="bankAccountNumber"
                    type="text"
                    label={<Label name="bankAccountNumber" />}
                    placeholder="9 to 18 digits"
                    isDisabled={isDisabled}
                    allowNumbersOnly
                    maxLength={18}
                />
            </Col>
            <Col xs={24} md={8}>
                <TextInput
                    name="bankIfsc"
                    type="text"
                    label={<Label name="bankIfsc" />}
                    placeholder="HDFC0001234"
                    isDisabled={isDisabled}
                    allowAlphabetsAndNumbersOnly
                    maxLength={11}
                />
            </Col>
            <Col xs={24} md={8}>
                <TextInput
                    name="bankBranch"
                    type="text"
                    label={<Label name="bankBranch" />}
                    placeholder="Optional"
                    isDisabled={isDisabled}
                    maxLength={100}
                />
            </Col>
            <Col xs={24}>
                <Help>
                    Shown to corporates when they pay a bill by bank transfer. They add their Peko
                    Account Number in the remarks so the credit can be matched.
                </Help>
            </Col>
            <Col xs={24} md={12}>
                <LedgerAccountSelect isDisabled={isDisabled} />
                <Help>
                    The same account in the books. Each verified payment is booked to it against the
                    Subscribers Advance Account. Corporates never see it.
                </Help>
            </Col>
        </Row>
    </ReviewCard>
);

export default BankAccountCard;
