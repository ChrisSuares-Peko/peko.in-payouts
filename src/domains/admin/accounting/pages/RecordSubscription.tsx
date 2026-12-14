import { useEffect, useState } from 'react';

import { Alert, Button, Card, Col, Flex, Form, Input, Row, Steps, Tooltip, Typography } from 'antd';
import dayjs from 'dayjs';
import { Formik, useFormikContext } from 'formik';
import { useNavigate } from 'react-router-dom';
import * as Yup from 'yup';

import DatePickerInput from '@components/atomic/inputs/DatePickerInput';
import SelectInput from '@components/atomic/inputs/SelectInput';
import TextInput from '@components/atomic/inputs/TextInput';
import { useAppDispatch, useAppSelector } from '@src/hooks/store';
import { showToast } from '@src/slices/apiSlice';
import { useFindRolesService } from '@utils/findRolesService';

import { subscriberDisplayName } from '../components/ledgers/subscriberColumns';
import { formatDate } from '../components/ledgers/vendorColumns';
import { NO_PERMISSION_TEXT } from '../components/manualOperations/JournalEditor';
import SummaryStrip from '../components/serviceDetail/SummaryStrip';
import TabHeader from '../components/serviceDetail/TabHeader';
import { manualJournalPath } from '../config/manualOperations';
import { ACCOUNTING_SERVICE_CATEGORY } from '../config/servicePaths';
import { faqHint } from '../faq/FaqHint';
import useManualSubscription from '../hooks/useManualSubscription';
import {
    ManualSubscriptionBillingType,
    ManualSubscriptionCatalogue,
    ManualSubscriptionPackage,
    ManualSubscriptionQuote,
    ManualSubscriptionRecordPayload,
} from '../types/manualSubscription';
import { formatInr } from '../utils/commission';
import {
    amountsFromTaxable,
    amountsFromTotal,
    discountOf,
    moneyInput,
    numberOf,
} from '../utils/manualSubscription';

export const RECORD_SUBSCRIPTION_TITLE = 'Record Subscription & Order Journal';

export const RECORD_SUBSCRIPTION_INTRO =
    'Record a Peko plan a customer paid for by bank transfer. Pick the customer and the plan, state the period and how many of them were bought, enter what was received, and record it: the plan goes live, the order and its documents are created, and the journal is recorded next.';

export const SUBSCRIPTION_FORM_LABELS = {
    customer: 'Customer',
    package: 'Plan',
    billingType: 'Period',
    quantity: 'Number Of Periods',
    startDate: 'Start Date',
    endDate: 'End Date',
    paymentDate: 'Payment Date',
    bankReference: 'Bank Reference',
    listPrice: 'List Price',
    planDiscount: 'Plan Discount',
    quotedTotal: 'Quoted Total',
    taxableAmount: 'Taxable Amount',
    gstAmount: 'GST Amount',
    totalAmount: 'Total Amount Paid',
    discount: 'Discount',
};

export const SUBSCRIPTION_FAQ = { screen: 'Manual Operations' as const, tab: 'Subscription' };

export const OVERPAID_TEXT =
    'The amount paid is above the quoted total. Lower it, or pick more periods.';

const DATE_FORMAT = 'YYYY-MM-DD';

const PERIOD_OPTIONS: { value: ManualSubscriptionBillingType; label: string }[] = [
    { value: 'MONTHLY', label: 'Monthly' },
    { value: 'ANNUALLY', label: 'Annually' },
];

const PERIOD_LABELS: Record<ManualSubscriptionBillingType, string> = {
    MONTHLY: 'Monthly',
    ANNUALLY: 'Annually',
};

const STEPS = [{ title: 'Subscription and order' }, { title: 'Journal' }];

const MAX_PERIODS = 60;

type RecordSubscriptionValues = {
    credentialId: string;
    packageId: string;
    billingType: ManualSubscriptionBillingType;
    quantity: string;
    startDate: string;
    endDate: string;
    paymentDate: string;
    bankReference: string;
    taxableAmount: string;
    totalAmount: string;
};

const initialValues = (): RecordSubscriptionValues => ({
    credentialId: '',
    packageId: '',
    billingType: 'ANNUALLY',
    quantity: '1',
    startDate: dayjs().format(DATE_FORMAT),
    endDate: '',
    paymentDate: dayjs().format(DATE_FORMAT),
    bankReference: '',
    taxableAmount: '',
    totalAmount: '',
});

const schema = Yup.object({
    credentialId: Yup.string().required('Pick the customer'),
    packageId: Yup.string().required('Pick the plan'),
    billingType: Yup.string().oneOf(['MONTHLY', 'ANNUALLY']).required('Pick the period'),
    quantity: Yup.number()
        .typeError('Enter how many periods were bought')
        .integer('Whole periods only')
        .min(1, 'At least one period')
        .max(MAX_PERIODS, `At most ${MAX_PERIODS} periods`)
        .required('Enter how many periods were bought'),
    startDate: Yup.string().required('Pick the start date'),
    paymentDate: Yup.string()
        .required('Pick the day the money arrived')
        .test('not-in-future', 'The payment date cannot be in the future', value =>
            value ? !dayjs(value).isAfter(dayjs(), 'day') : true
        ),
    bankReference: Yup.string().max(60, 'At most 60 characters'),
    taxableAmount: Yup.number()
        .typeError('Enter the taxable amount')
        .moreThan(0, 'Must be above zero')
        .required('Enter the taxable amount'),
    totalAmount: Yup.number()
        .typeError('Enter the total amount paid')
        .moreThan(0, 'Must be above zero')
        .required('Enter the total amount paid'),
});

const priceLabel = (pkg: ManualSubscriptionPackage) =>
    PERIOD_OPTIONS.map(period => {
        const price = pkg.packagePrices[period.value.toLowerCase() as 'monthly' | 'annually'];
        return price === null || price === undefined || price === ''
            ? null
            : `${period.label} ${formatInr(Number(price))}`;
    })
        .filter(Boolean)
        .join(' / ');

const packageOptionsOf = (catalogue: ManualSubscriptionCatalogue | null) =>
    (catalogue?.packages ?? []).map(pkg => ({
        value: String(pkg.id),
        label: `${pkg.packageName} · ${priceLabel(pkg)}`,
    }));

const PERIOD_UNITS: Record<ManualSubscriptionBillingType, [string, string]> = {
    MONTHLY: ['month', 'months'],
    ANNUALLY: ['year', 'years'],
};

const periodLabel = (billingType: ManualSubscriptionBillingType, quantity: number) =>
    `${quantity} ${PERIOD_UNITS[billingType][quantity === 1 ? 0 : 1]}`;

const currentPlanNote = (catalogue: ManualSubscriptionCatalogue | null) => {
    const plan = catalogue?.customer.currentPlan;
    if (!plan) return null;
    const period = plan.billingType ? ` (${PERIOD_LABELS[plan.billingType]})` : '';
    const until = plan.subscriptionEndDate ? ` until ${formatDate(plan.subscriptionEndDate)}` : '';
    const mandate = plan.hasMandate ? ' Its auto-pay mandate will be cancelled.' : '';
    return `Holds ${plan.packageName || 'a plan'}${period}${until}. It will be marked upgraded when this plan is recorded.${mandate}`;
};

const quoteItems = (quote: ManualSubscriptionQuote) => [
    { label: SUBSCRIPTION_FORM_LABELS.listPrice, value: formatInr(quote.listPrice) },
    { label: SUBSCRIPTION_FORM_LABELS.planDiscount, value: formatInr(quote.planDiscount) },
    { label: SUBSCRIPTION_FORM_LABELS.quotedTotal, value: formatInr(quote.total) },
];

const ReadOnlyField = ({ label, value }: { label: string; value: string }) => (
    <Form.Item
        label={
            <span title="">
                {label}
                {faqHint(SUBSCRIPTION_FAQ.screen, SUBSCRIPTION_FAQ.tab, label)}
            </span>
        }
        colon={false}
    >
        <Input value={value} disabled aria-label={label} />
    </Form.Item>
);

const labelWithHint = (label: string) => (
    <span>
        {label}
        {faqHint(SUBSCRIPTION_FAQ.screen, SUBSCRIPTION_FAQ.tab, label)}
    </span>
);

type FormBodyProps = ReturnType<typeof useManualSubscription> & {
    canPost: boolean;
    isSaving: boolean;
    recordReason: string | null;
};

const SubscriptionFormBody = ({
    customers,
    isSearching,
    searchCustomers,
    catalogue,
    isLoadingCatalogue,
    loadCatalogue,
    quote,
    quoteReason,
    quoteRefused,
    isQuoting,
    requestQuote,
    clearQuote,
    goLiveDate,
    canPost,
    isSaving,
    recordReason,
}: FormBodyProps) => {
    const { values, setFieldValue, submitForm } = useFormikContext<RecordSubscriptionValues>();
    const [customerQuery, setCustomerQuery] = useState('');

    useEffect(() => {
        const timer = setTimeout(() => searchCustomers(customerQuery), 300);
        return () => clearTimeout(timer);
    }, [customerQuery, searchCustomers]);

    useEffect(() => {
        if (values.credentialId) loadCatalogue(values.credentialId);
    }, [values.credentialId, loadCatalogue]);

    const quantity = numberOf(values.quantity);
    const quoteReady =
        Boolean(values.credentialId && values.packageId && values.startDate) &&
        quantity !== null &&
        Number.isInteger(quantity) &&
        quantity >= 1 &&
        quantity <= MAX_PERIODS;

    useEffect(() => {
        if (!quoteReady || quantity === null) {
            clearQuote();
            return;
        }
        requestQuote({
            credentialId: values.credentialId,
            packageId: values.packageId,
            billingType: values.billingType,
            quantity,
            startDate: values.startDate,
        });
    }, [
        quoteReady,
        quantity,
        values.credentialId,
        values.packageId,
        values.billingType,
        values.startDate,
        requestQuote,
        clearQuote,
    ]);

    useEffect(() => {
        setFieldValue('endDate', quote ? quote.endDate : '');
        setFieldValue('taxableAmount', quote ? moneyInput(quote.taxable) : '');
        setFieldValue('totalAmount', quote ? moneyInput(quote.total) : '');
    }, [quote, setFieldValue]);

    const customerOptions = customers.map(customer => ({
        value: String(customer.credentialId),
        label: `${subscriberDisplayName(customer)} · ${customer.username || customer.credentialId}`,
    }));
    if (
        values.credentialId &&
        catalogue &&
        !customerOptions.some(option => option.value === values.credentialId)
    ) {
        customerOptions.unshift({
            value: String(catalogue.customer.credentialId),
            label: `${catalogue.customer.name || catalogue.customer.username || catalogue.customer.credentialId} · ${catalogue.customer.username || catalogue.customer.credentialId}`,
        });
    }

    const packageOptions = packageOptionsOf(catalogue);
    const rateLocked = quote?.taxRateType === 'FLAT';
    const taxable = numberOf(values.taxableAmount);
    const total = numberOf(values.totalAmount);
    const gst =
        taxable !== null && total !== null ? Math.round((total - taxable) * 100) / 100 : null;
    const discount = quote ? discountOf(quote.taxable, taxable) : null;
    const overpaid = discount !== null && discount < 0;
    const beforeGoLive = Boolean(
        goLiveDate &&
        values.paymentDate &&
        dayjs(values.paymentDate).isBefore(dayjs(goLiveDate), 'day')
    );
    const planNote = currentPlanNote(catalogue);

    const onTotalChange = (next: string) => {
        const parsed = numberOf(next);
        if (!quote || parsed === null) return;
        setFieldValue('taxableAmount', moneyInput(amountsFromTotal(parsed, quote.taxRate).taxable));
    };

    const onTaxableChange = (next: string) => {
        const parsed = numberOf(next);
        if (!quote || parsed === null) return;
        setFieldValue('totalAmount', moneyInput(amountsFromTaxable(parsed, quote.taxRate).total));
    };

    const recordHint = (() => {
        if (!canPost) return NO_PERMISSION_TEXT;
        if (quoteRefused) return quoteReason || 'The customer already holds this plan';
        if (!quote) return 'Pick the customer, the plan and the periods to get the price';
        if (overpaid) return OVERPAID_TEXT;
        return '';
    })();
    const canRecord = recordHint === '' && !isQuoting;

    return (
        <Flex vertical gap={16}>
            <Card className="rounded-xl border border-borderCard shadow-none" title="Subscription">
                {planNote && <Alert type="info" showIcon className="mb-4" message={planNote} />}
                <Row gutter={[16, 0]}>
                    <Col xs={24} md={12} xl={8}>
                        <SelectInput
                            name="credentialId"
                            label={labelWithHint(SUBSCRIPTION_FORM_LABELS.customer)}
                            placeholder="Search by name or user id"
                            options={customerOptions}
                            showSearch
                            filterOption={false}
                            onSearch={setCustomerQuery}
                            loading={isSearching}
                            isRequired
                            handleChange={() => setFieldValue('packageId', '')}
                        />
                    </Col>
                    <Col xs={24} md={12} xl={8}>
                        <SelectInput
                            name="packageId"
                            label={labelWithHint(SUBSCRIPTION_FORM_LABELS.package)}
                            placeholder="Pick the plan"
                            options={packageOptions}
                            isDisabled={!values.credentialId || isLoadingCatalogue}
                            loading={isLoadingCatalogue}
                            isRequired
                        />
                    </Col>
                    <Col xs={24} md={12} xl={4}>
                        <SelectInput
                            name="billingType"
                            label={labelWithHint(SUBSCRIPTION_FORM_LABELS.billingType)}
                            placeholder="Period"
                            options={PERIOD_OPTIONS}
                            isRequired
                        />
                    </Col>
                    <Col xs={24} md={12} xl={4}>
                        <TextInput
                            name="quantity"
                            type="text"
                            label={labelWithHint(SUBSCRIPTION_FORM_LABELS.quantity)}
                            placeholder="Periods bought"
                            allowNumbersOnly
                            maxLength={2}
                            isRequired
                        />
                    </Col>
                    <Col xs={24} md={12} xl={6}>
                        <DatePickerInput
                            name="startDate"
                            label={labelWithHint(SUBSCRIPTION_FORM_LABELS.startDate)}
                            placeholder="Start date"
                            allowClear={false}
                            isRequired
                        />
                    </Col>
                    <Col xs={24} md={12} xl={6}>
                        <DatePickerInput
                            name="endDate"
                            label={labelWithHint(SUBSCRIPTION_FORM_LABELS.endDate)}
                            placeholder="End date"
                            allowClear={false}
                            isDisabled
                        />
                    </Col>
                    <Col xs={24} md={12} xl={6}>
                        <DatePickerInput
                            name="paymentDate"
                            label={labelWithHint(SUBSCRIPTION_FORM_LABELS.paymentDate)}
                            placeholder="Payment date"
                            maxDate={dayjs()}
                            allowClear={false}
                            isRequired
                        />
                    </Col>
                    <Col xs={24} md={12} xl={6}>
                        <TextInput
                            name="bankReference"
                            type="text"
                            label={labelWithHint(SUBSCRIPTION_FORM_LABELS.bankReference)}
                            placeholder="UTR or transfer reference"
                            maxLength={60}
                        />
                    </Col>
                </Row>
                {beforeGoLive && (
                    <Alert
                        type="warning"
                        showIcon
                        message={`The payment date is before the accounting go-live date (${formatDate(goLiveDate || '')}). The plan is recorded all the same, but its journal cannot be posted in these books.`}
                    />
                )}
            </Card>

            <Card className="rounded-xl border border-borderCard shadow-none" title="Amount">
                {quoteRefused && quoteReason && (
                    <Alert type="error" showIcon className="mb-4" message={quoteReason} />
                )}
                {!quoteRefused && quoteReason && (
                    <Alert
                        type="warning"
                        showIcon
                        className="mb-4"
                        message="The price could not be worked out"
                        description={quoteReason}
                    />
                )}
                {quote ? (
                    <Flex vertical gap={16}>
                        <SummaryStrip
                            items={quoteItems(quote)}
                            faq={SUBSCRIPTION_FAQ}
                            footnote={`${quote.packageName}, ${periodLabel(quote.billingType, quote.quantity)} at today’s rate. GST at ${quote.taxRate}% on top of the price; the list price and the plan discount are per period.`}
                        />
                        <Row gutter={[16, 0]}>
                            <Col xs={24} md={12} xl={6}>
                                <TextInput
                                    name="taxableAmount"
                                    type="text"
                                    label={labelWithHint(SUBSCRIPTION_FORM_LABELS.taxableAmount)}
                                    placeholder="Taxable amount"
                                    allowDecimalsOnly
                                    isDisabled={rateLocked}
                                    handleChange={onTaxableChange}
                                    isRequired
                                />
                            </Col>
                            <Col xs={24} md={12} xl={6}>
                                <ReadOnlyField
                                    label={SUBSCRIPTION_FORM_LABELS.gstAmount}
                                    value={gst === null ? '' : formatInr(gst)}
                                />
                            </Col>
                            <Col xs={24} md={12} xl={6}>
                                <TextInput
                                    name="totalAmount"
                                    type="text"
                                    label={labelWithHint(SUBSCRIPTION_FORM_LABELS.totalAmount)}
                                    placeholder="Total amount paid"
                                    allowDecimalsOnly
                                    isDisabled={rateLocked}
                                    handleChange={onTotalChange}
                                    isRequired
                                />
                            </Col>
                            <Col xs={24} md={12} xl={6}>
                                <ReadOnlyField
                                    label={SUBSCRIPTION_FORM_LABELS.discount}
                                    value={discount === null ? '' : formatInr(discount)}
                                />
                            </Col>
                        </Row>
                        {overpaid && <Alert type="error" showIcon message={OVERPAID_TEXT} />}
                        {rateLocked && (
                            <Typography.Text className="text-xs text-textBody">
                                GST is set as a flat amount, so the amounts cannot be changed here.
                            </Typography.Text>
                        )}
                    </Flex>
                ) : (
                    <Typography.Text className="text-[13px] text-textBody">
                        {isQuoting
                            ? 'Working out the price…'
                            : 'Pick the customer, the plan and the periods to see the price at today’s rate.'}
                    </Typography.Text>
                )}
            </Card>

            {recordReason && (
                <Alert type="error" showIcon message="Not recorded" description={recordReason} />
            )}

            <Flex justify="flex-end" gap={8}>
                <Tooltip title={recordHint}>
                    <Button
                        type="primary"
                        loading={isSaving}
                        disabled={!canRecord}
                        onClick={() => submitForm()}
                    >
                        Record subscription
                    </Button>
                </Tooltip>
            </Flex>
        </Flex>
    );
};

const RecordSubscription = () => {
    const navigate = useNavigate();
    const dispatch = useAppDispatch();
    const { services } = useAppSelector(state => state.reducer.services) ?? {};
    const access = useFindRolesService(
        services?.data,
        'Manual Operations',
        ACCOUNTING_SERVICE_CATEGORY
    );
    const canPost = Boolean(access?.update);
    const manual = useManualSubscription();
    const [isSaving, setIsSaving] = useState(false);
    const [recordReason, setRecordReason] = useState<string | null>(null);

    const onSubmit = async (values: RecordSubscriptionValues) => {
        if (!canPost) return;
        setIsSaving(true);
        setRecordReason(null);
        const body: ManualSubscriptionRecordPayload = {
            credentialId: values.credentialId,
            packageId: values.packageId,
            billingType: values.billingType,
            quantity: Number(values.quantity),
            startDate: values.startDate,
            paymentDate: values.paymentDate,
            ...(values.bankReference.trim() ? { bankReference: values.bankReference.trim() } : {}),
            totalAmount: Number(values.totalAmount),
            taxableAmount: Number(values.taxableAmount),
        };
        const result = await manual.record(body);
        setIsSaving(false);
        if (!result.success) {
            setRecordReason(result.reason || 'The subscription could not be recorded');
            return;
        }
        dispatch(
            showToast({
                description: `Subscription recorded, order ${result.corporateTxnId}. Now record its journal.`,
                variant: 'success',
            })
        );
        navigate(manualJournalPath(result.corporateTxnId, 'transaction'));
    };

    return (
        <Flex vertical gap={20}>
            <TabHeader title={RECORD_SUBSCRIPTION_TITLE} description={RECORD_SUBSCRIPTION_INTRO} />
            <Steps
                size="small"
                current={0}
                labelPlacement="vertical"
                items={STEPS}
                className="max-w-[480px]"
            />
            <Formik initialValues={initialValues()} validationSchema={schema} onSubmit={onSubmit}>
                {formik => (
                    <Form layout="vertical" onFinish={() => formik.handleSubmit()}>
                        <SubscriptionFormBody
                            {...manual}
                            canPost={canPost}
                            isSaving={isSaving}
                            recordReason={recordReason}
                        />
                    </Form>
                )}
            </Formik>
        </Flex>
    );
};

export default RecordSubscription;
