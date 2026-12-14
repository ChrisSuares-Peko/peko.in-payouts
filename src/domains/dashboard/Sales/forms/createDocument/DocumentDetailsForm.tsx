import { useEffect, useRef } from 'react';

import { Flex, Form, Switch, Typography } from 'antd';
import dayjs from 'dayjs';
import { getIn, useFormikContext } from 'formik';

import DatePickerInput from '@components/atomic/inputs/DatePickerInput';
import SelectInput from '@components/atomic/inputs/SelectInput';
import SelectInputWithSearch from '@components/atomic/inputs/SelectInputWithSearch';
import TextInput from '@components/atomic/inputs/TextInput';
import { DropDown } from '@customtypes/general';
import { useAppDispatch } from '@src/hooks/hooks';
import { showToast } from '@src/slices/apiSlice';

import { CURRENCY_OPTIONS, REVERSE_CHARGE_CATEGORY_OPTIONS } from '../../constants/createDocument';
import { PAYMENT_MODE_OPTIONS } from '../../constants/settings';
import { CreateDocumentFormValues } from '../../types/createDocument';
import { exceedsCashLimit } from '../../utils/cashLimit';

// A cash sale is settled on the spot — in cash or by bank transfer only.
const CASH_SALE_PAYMENT_MODE_OPTIONS = PAYMENT_MODE_OPTIONS.filter(o =>
    ['CASH', 'BANK'].includes(o.value)
);

interface DocumentDetailsFormProps {
    sectionTitle?: string;
    numberLabel?: string;
    numberPlaceholder?: string;
    dateLabel?: string;
    dueDateLabel?: string;
    autoUpdateDocNumber?: boolean;
    hidePaymentMode?: boolean;
    isEditMode?: boolean;
    // Date of Supply, Place of Supply and reverse charge are invoice-only (as in Invoicing).
    isInvoice?: boolean;
    // Settings → Default Due Days (the caller falls back to 14).
    defaultDueDays?: number;
    stateOptions?: DropDown;
}

const DocumentDetailsForm = ({
    sectionTitle = 'Document Details',
    numberLabel = 'Document Number',
    numberPlaceholder = 'Enter Document Number',
    dateLabel = 'Document Date',
    dueDateLabel = 'Due Date',
    autoUpdateDocNumber = false,
    hidePaymentMode = false,
    isEditMode = false,
    isInvoice = false,
    defaultDueDays = 14,
    stateOptions = [],
}: DocumentDetailsFormProps) => {
    const { values, setFieldValue, errors, submitCount } =
        useFormikContext<CreateDocumentFormValues>();
    const isInternational = values.document.type === 'INTERNATIONAL';
    const isCashSale = !!values.document.isCashSale;
    // AntD's DatePicker `minDate` bound is inclusive, so the document date itself is the
    // earliest valid due date — same-day due dates are valid.
    const minDueDate = values.document.documentDate
        ? dayjs(values.document.documentDate)
        : undefined;

    // When the user changes the document date, move the due date by the same amount so the
    // payment term is kept — the default N days, or whatever term the user set by hand. The
    // first value seen — initial load / edit prefill — is left untouched.
    const prevDocumentDateRef = useRef<string | undefined>(undefined);
    useEffect(() => {
        const prev = prevDocumentDateRef.current;
        const next = values.document.documentDate;
        prevDocumentDateRef.current = next;
        if (!prev || !next || prev === next) return;
        const { dueDate } = values.document;
        const termDays = dueDate ? dayjs(dueDate).diff(dayjs(prev), 'day') : defaultDueDays;
        setFieldValue(
            'document.dueDate',
            dayjs(next).add(Math.max(termDays, 0), 'day').format('YYYY-MM-DD')
        );
        // Only reacts to document-date changes; dueDate is read, not a trigger.
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [values.document.documentDate, defaultDueDays, setFieldValue]);

    // Cash sale offers only Cash / Bank Transfer — anything else falls back to Cash.
    useEffect(() => {
        if (isCashSale && !['CASH', 'BANK'].includes(values.additional.paymentMode)) {
            setFieldValue('additional.paymentMode', 'CASH');
        }
    }, [isCashSale, values.additional.paymentMode, setFieldValue]);

    // Sec 269ST: ₹2,00,000 or more can't be received in cash for one invoice — switch the mode to
    // Bank Transfer and tell the user (the schema still blocks Cash if it is picked again).
    const dispatch = useAppDispatch();
    const showPaymentMode = !hidePaymentMode;
    useEffect(() => {
        if (
            showPaymentMode &&
            exceedsCashLimit(
                values.additional.paymentMode,
                values.additional.amountPaid,
                values.document.currency
            )
        ) {
            setFieldValue('additional.paymentMode', 'BANK');
            dispatch(
                showToast({
                    description:
                        'Cash of ₹2,00,000 or more is not allowed for one invoice (Sec 269ST). Payment Mode changed to Bank Transfer.',
                    variant: 'warning',
                })
            );
        }
    }, [
        showPaymentMode,
        values.additional.paymentMode,
        values.additional.amountPaid,
        values.document.currency,
        setFieldValue,
        dispatch,
    ]);

    // Reverse charge (Sec 9(3)/9(4)) is a GST rule between registered businesses: domestic INR
    // invoices only, never a cash sale.
    const isForeignCurrency = !!values.document.currency && values.document.currency !== 'INR';
    const canReverseCharge = isInvoice && !isInternational && !isCashSale && !isForeignCurrency;
    const isReverseCharge = !!values.document.isReverseCharge;
    // Rule 46(n): invoices only.
    const showPlaceOfSupply = isInvoice && !isInternational;
    useEffect(() => {
        if (!canReverseCharge && values.document.isReverseCharge) {
            setFieldValue('document.isReverseCharge', false);
        }
    }, [canReverseCharge, values.document.isReverseCharge, setFieldValue]);

    // Turning reverse charge on marks every item as RCM (freight stays charged) — untick the
    // ones the supplier charges GST on. RCM lines are always GST-exclusive.
    const handleReverseChargeToggle = (checked: boolean) => {
        setFieldValue('document.isReverseCharge', checked);
        if (!checked) return;
        setFieldValue(
            'items',
            values.items.map(item => ({ ...item, reverseCharge: true, taxMode: 'Exclusive' }))
        );
    };
    const buyerGstin = values.buyer.gstNumber?.trim();
    // "Mark at least one line as RCM" has no input of its own — shown under the switch.
    const reverseChargeError =
        submitCount > 0
            ? (getIn(errors, 'document.isReverseCharge') as string | undefined)
            : undefined;

    return (
        <Form layout="vertical" className="w-full [&_.ant-form-item]:mb-0">
            <Flex vertical gap={14} className="w-full">
                <Typography.Text className="text-xl font-medium">{sectionTitle}</Typography.Text>

                <Flex vertical gap={4}>
                    <span className="ant-form-item-label" style={{ paddingBottom: 0 }}>
                        {numberLabel}
                    </span>
                    <Flex gap={8} align="flex-start" className="flex-row">
                        {/* The number is fixed once issued — edit keeps it as it is. */}
                        <TextInput
                            name="document.documentPrefix"
                            placeholder="Prefix"
                            type="text"
                            formItemClass="m-0 w-24"
                            isDisabled={isEditMode}
                            isRequired
                        />
                        <TextInput
                            name="document.documentNumber"
                            placeholder={numberPlaceholder}
                            type="text"
                            formItemClass="m-0 flex-1"
                            isDisabled={isEditMode || autoUpdateDocNumber}
                            isRequired
                        />
                    </Flex>
                </Flex>

                {isInternational && (
                    <Flex className="w-full [&_.ant-form-item]:mb-0 [&_.ant-form-item]:w-full">
                        <SelectInputWithSearch
                            name="document.currency"
                            placeholder="Select Currency"
                            options={CURRENCY_OPTIONS}
                            isRequired
                        />
                    </Flex>
                )}

                <DatePickerInput
                    name="document.documentDate"
                    label={dateLabel}
                    placeholder="Select date"
                    classes="w-full"
                    formItemClass="m-0"
                    needConfirm={false}
                    maxDate={dayjs()}
                    isRequired
                />

                <DatePickerInput
                    name="document.dueDate"
                    label={dueDateLabel}
                    placeholder="Select date"
                    classes="w-full"
                    formItemClass="m-0"
                    needConfirm={false}
                    minDate={minDueDate}
                    isRequired
                />

                {isInvoice && (
                    <DatePickerInput
                        name="document.dateOfSupply"
                        label="Date of Supply"
                        placeholder="Select date"
                        classes="w-full"
                        formItemClass="m-0"
                        needConfirm={false}
                    />
                )}

                {showPlaceOfSupply && (
                    <Flex className="w-full [&_.ant-form-item]:mb-0 [&_.ant-form-item]:w-full">
                        <SelectInputWithSearch
                            name="document.placeOfSupply"
                            label="Place of Supply"
                            placeholder="Select State"
                            options={stateOptions}
                            isRequired={!isCashSale}
                        />
                    </Flex>
                )}

                {showPaymentMode && (
                    <SelectInput
                        name="additional.paymentMode"
                        label="Payment Mode"
                        placeholder="Select payment mode"
                        options={isCashSale ? CASH_SALE_PAYMENT_MODE_OPTIONS : PAYMENT_MODE_OPTIONS}
                        isRequired
                    />
                )}

                {canReverseCharge && (
                    <Flex vertical gap={8}>
                        <Flex align="center" gap={8}>
                            <Switch
                                id="document.isReverseCharge"
                                size="small"
                                checked={isReverseCharge}
                                onChange={handleReverseChargeToggle}
                            />
                            <Typography.Text>Reverse charge (RCM)</Typography.Text>
                        </Flex>
                        {reverseChargeError && (
                            <Typography.Text type="danger" className="text-xs">
                                {reverseChargeError}
                            </Typography.Text>
                        )}
                        {isReverseCharge && (
                            <>
                                <SelectInput
                                    name="document.reverseChargeCategory"
                                    label="Reverse charge category"
                                    placeholder="Select category"
                                    options={REVERSE_CHARGE_CATEGORY_OPTIONS}
                                    isRequired
                                />
                                <Typography.Text type="secondary" className="text-xs">
                                    {buyerGstin
                                        ? `Recipient GSTIN ${buyerGstin} pays the GST on lines marked RCM. It is shown on the invoice but not added to the total.`
                                        : "Add the customer's GSTIN — under reverse charge the recipient pays the GST."}
                                </Typography.Text>
                            </>
                        )}
                    </Flex>
                )}
            </Flex>
        </Form>
    );
};

export default DocumentDetailsForm;
