import { Col, Flex, Row } from 'antd';

import MultiSelectInput from '@components/atomic/inputs/MultiSelectInput';
import TextInput from '@components/atomic/inputs/TextInput';

import BankAccountCard from './BankAccountCard';
import ServiceLimitsCard from './ServiceLimitsCard';
import { Help, Label } from './SettingsFieldParts';
import {
    // BILL_PAYMENT_METHOD_OPTIONS,
    ELIGIBLE_SERVICE_OPTIONS,
    // RETRY_DAY_OPTIONS,
    // lastRetryDay,
} from '../../../utils/postpaid/settingsForm';
import ReviewCard from '../applications/ReviewCard';

type SettingsFormFieldsProps = {
    isDisabled: boolean;
};

const SettingsFormFields = ({ isDisabled }: SettingsFormFieldsProps) => (
    <Flex vertical gap={16}>
        <ReviewCard title="Billing">
            <Row gutter={[16, 0]}>
                <Col xs={24} md={12}>
                    <TextInput
                        name="paymentDays"
                        type="text"
                        label={<Label name="paymentDays" />}
                        placeholder="15 to 28 days"
                        isRequired
                        isDisabled={isDisabled}
                        allowNumbersOnly
                        maxLength={2}
                    />
                    <Help>
                        Each account’s bill is issued on its own day of the month, the day it was
                        activated (the 28th for the 29th to 31st), and is due this many days later.
                        A due date on a Saturday or Sunday moves to the Monday after.
                    </Help>
                </Col>
                {/* Autopay is not offered for now; retry days and the method choice come back with it.
                <Col xs={24} md={12}>
                    <MultiSelectInput
                        name="retryDays"
                        label={<Label name="retryDays" />}
                        placeholder="Days after the due date to retry a failed charge"
                        options={RETRY_DAY_OPTIONS}
                        isDisabled={isDisabled}
                        maxCount={5}
                    />
                    <Help>
                        If an autopay charge fails, it’s tried again on these days. Up to 5.
                    </Help>
                </Col>
                <Col xs={24}>
                    <MultiSelectInput
                        name="paymentMethods"
                        label={<Label name="paymentMethods" />}
                        placeholder="How corporates may pay their bills"
                        options={BILL_PAYMENT_METHOD_OPTIONS}
                        isDisabled={isDisabled}
                        isRequired
                    />
                    <Help>What corporates can choose when they activate Postpaid.</Help>
                </Col> */}
            </Row>
        </ReviewCard>
        <BankAccountCard isDisabled={isDisabled} />
        <ReviewCard title="Overdue">
            <Row gutter={[16, 0]}>
                <Col xs={24} md={12}>
                    <TextInput
                        name="graceDays"
                        type="text"
                        label={<Label name="graceDays" />}
                        placeholder="Days after the due date before Postpaid pauses"
                        isRequired
                        isDisabled={isDisabled}
                        allowNumbersOnly
                        maxLength={3}
                    />
                    <Help>
                        A bill not paid this many days after its due date becomes overdue and pauses
                        Postpaid.
                    </Help>
                </Col>
                {/*
                <Col xs={24} md={12}>
                    <TextInput
                        name="lateFee"
                        type="text"
                        label={<Label name="lateFee" />}
                        placeholder="Leave empty for no late fee"
                        prefix="₹"
                        isDisabled={isDisabled}
                        allowTwoDecimalsOnly
                        maxLength={15}
                    />
                    <Help>
                        Charged once on each bill that turns overdue after the grace days and added
                        to the next bill. Ops can waive it on the account. Leave empty for no fee.
                    </Help>
                </Col>
                */}
            </Row>
        </ReviewCard>
        <ReviewCard title="Approvals">
            <Row gutter={[16, 0]}>
                <Col xs={24} md={12}>
                    <TextInput
                        name="approvalLimit"
                        type="text"
                        label={<Label name="approvalLimit" />}
                        placeholder="Limits above this need a second admin"
                        prefix="₹"
                        isRequired
                        isDisabled={isDisabled}
                        allowTwoDecimalsOnly
                        maxLength={15}
                    />
                    <Help>
                        A limit above this, or one a rule flags for review, needs a second admin.
                    </Help>
                </Col>
            </Row>
        </ReviewCard>
        <ReviewCard title="Eligible services">
            <MultiSelectInput
                name="eligibleServices"
                label={<Label name="eligibleServices" />}
                placeholder="Services that can use Postpaid"
                options={ELIGIBLE_SERVICE_OPTIONS}
                isDisabled={isDisabled}
                filterOption
                showSelectAll
            />
            <Help>Rule engines can narrow this list for their corporates, never widen it.</Help>
        </ReviewCard>
        <ServiceLimitsCard isDisabled={isDisabled} />
    </Flex>
);

export default SettingsFormFields;
