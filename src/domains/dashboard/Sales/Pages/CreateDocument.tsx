import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';

import { ArrowRightOutlined, SettingOutlined } from '@ant-design/icons';
import { Button, Flex, Form, Segmented, Select, Switch, Typography } from 'antd';
import dayjs from 'dayjs';
import { Formik, FormikProps } from 'formik';
import { useLocation, useNavigate, useParams } from 'react-router-dom';

import TextInput from '@components/atomic/inputs/TextInput';
import { paths } from '@src/routes/paths';

import CreateDocumentSkeleton from '../components/createDocument/CreateDocumentSkeleton';
import ItemsTable from '../components/createDocument/ItemsTable';
import SummarySection from '../components/createDocument/SummarySection';
import SettingsDrawer from '../components/SettingsDrawer';
import { CURRENCY_OPTIONS, DOC_CONFIG } from '../constants/createDocument';
import AdditionalInfoForm from '../forms/createDocument/AdditionalInfoForm';
import BuyerDetailsForm from '../forms/createDocument/BuyerDetailsForm';
import DocumentDetailsForm from '../forms/createDocument/DocumentDetailsForm';
import useCreateDocument from '../hooks/useCreateDocument';
import { useFormAutoFocus } from '../hooks/useFormAutoFocus';
import useIndianStates from '../hooks/useIndianStates';
import useSettings from '../hooks/useSettings';
import {
    createDocumentSchema,
    createInvoiceDocumentSchema,
    withDocumentNumberRules,
} from '../schema/createDocumentSchema';
import { CreateDocumentFormValues } from '../types/createDocument';
import { DocumentType, DOC_LABEL } from '../types/documents';
import { SettingsFormValues } from '../types/settings';
import { splitSettingsValues } from '../utils/settingsUtils';

const EMPTY_INITIAL_VALUES: CreateDocumentFormValues = {
    buyer: {
        name: '',
        gstNumber: '',
        address: '',
        city: '',
        state: '',
        country: '',
        pincode: '',
        email: '',
        phoneNumber: '',
        saveCustomer: false,
    },
    document: {
        type: 'DOMESTIC',
        documentPrefix: '',
        documentNumber: '',
        currency: '',
        exchangeRate: '',
        documentDate: '',
        dueDate: '',
        dateOfSupply: '',
        isCashSale: false,
        isReverseCharge: false,
        reverseChargeCategory: '',
        placeOfSupply: '',
    },
    items: [
        {
            name: '',
            hsn: '',
            quantity: '',
            unit: '',
            unitPrice: '',
            discount: '0',
            taxRate: '0',
            taxMode: 'Exclusive',
            netAmount: '',
        },
    ],
    // No freight row until "Add Freight".
    freight: null,
    additional: {
        termsAndConditions: '',
        notes: '',
        shippingCost: '',
        isShippingTaxable: false,
        amountPaid: '',
        // Bank Transfer by default, not Cash (Sec 269ST cash limit).
        paymentMode: 'BANK',
        signature: null,
        removeSignature: false,
    },
};

interface CreateDocumentProps {
    documentType: DocumentType;
}

const CreateDocument: React.FC<CreateDocumentProps> = ({ documentType }) => {
    const navigate = useNavigate();
    const location = useLocation();
    const { id: documentId } = useParams<{ id?: string }>();
    const isEditMode = !!documentId;
    const isInvoice = documentType === 'INVOICE';
    const config = DOC_CONFIG[documentType];
    const state = location.state as { fromQuotationId?: string; fromSalesOrderId?: string } | null;
    const fromSourceId = state?.fromQuotationId ?? state?.fromSalesOrderId;

    const {
        customers,
        editInitialValues,
        convertInitialValues,
        nextDocumentNumber,
        businessState,
        isInitialLoading,
        isSubmitting,
        handleDocument,
    } = useCreateDocument(documentType, documentId, fromSourceId, state?.fromQuotationId);
    const {
        settings,
        saveSettings,
        isLoading: settingsLoading,
    } = useSettings({ skipProfile: true });
    const { stateOptions, isLoading: statesLoading } = useIndianStates();
    const [transactionType, setTransactionType] = useState<'DOMESTIC' | 'INTERNATIONAL'>(
        'DOMESTIC'
    );
    const [settingsOpen, setSettingsOpen] = useState(false);

    const baseSchema = isInvoice ? createInvoiceDocumentSchema : createDocumentSchema;
    // Number format (Rule 46(b)) is checked on new documents only — edit keeps the issued number.
    const formSchema = useMemo(
        () => (isEditMode ? baseSchema : withDocumentNumberRules(baseSchema)),
        [baseSchema, isEditMode]
    );
    const { handleFormSubmitWithAutoFocus } = useFormAutoFocus({ schema: formSchema });

    const typeLabel = DOC_LABEL[documentType];

    // Settings saved from the drawer on this page. Applied to the open form directly instead of
    // re-fetching settings, which would swap the page for its skeleton and wipe what the user
    // has already typed.
    const formikRef = useRef<FormikProps<CreateDocumentFormValues>>(null);
    const [savedSettings, setSavedSettings] = useState<SettingsFormValues | null>(null);
    const liveSettings = savedSettings ?? settings;
    const autoUpdateDocumentNumber = liveSettings?.autoUpdateDocNumber ?? false;
    const handleSettingsSaved = useCallback(
        (values: SettingsFormValues) => {
            setSavedSettings(values);
            const form = formikRef.current;
            if (!form || isEditMode) return;
            const prefix = values.documentPrefixes?.[typeLabel];
            if (prefix !== undefined) form.setFieldValue('document.documentPrefix', prefix);
            const { documentDate } = form.values.document;
            if (documentDate && values.defaultDueDays) {
                form.setFieldValue(
                    'document.dueDate',
                    dayjs(documentDate).add(values.defaultDueDays, 'day').format('YYYY-MM-DD')
                );
            }
        },
        [isEditMode, typeLabel]
    );

    const sourceType = (convertInitialValues?.document ?? editInitialValues?.document)?.type;
    useEffect(() => {
        if (sourceType) setTransactionType(sourceType);
    }, [sourceType]);

    const defaultTaxRate = settings?.gstPercent ?? '0';
    // Terms & Notes come from the settings of the document type being created.
    const documentText = settings?.documentTexts?.[typeLabel];

    const settingsInitialValues = useMemo<CreateDocumentFormValues>(() => {
        const now = dayjs();
        return {
            ...EMPTY_INITIAL_VALUES,
            items: [
                {
                    ...EMPTY_INITIAL_VALUES.items[0],
                    taxRate: defaultTaxRate,
                    itemId: crypto.randomUUID(),
                },
            ],
            document: {
                ...EMPTY_INITIAL_VALUES.document,
                documentPrefix: settings?.documentPrefixes?.[typeLabel] ?? '',
                documentNumber: nextDocumentNumber,
                currency: 'INR',
                documentDate: now.format('YYYY-MM-DD'),
                dueDate: now.add(settings?.defaultDueDays ?? 14, 'day').format('YYYY-MM-DD'),
            },
            additional: {
                ...EMPTY_INITIAL_VALUES.additional,
                termsAndConditions: documentText?.termsAndConditions || '',
                notes: documentText?.notes || '',
                paymentMode: settings?.paymentMode || EMPTY_INITIAL_VALUES.additional.paymentMode,
            },
        };
    }, [settings, typeLabel, nextDocumentNumber, defaultTaxRate, documentText]);

    let initialValues: CreateDocumentFormValues;
    if (isEditMode) {
        initialValues = editInitialValues ?? EMPTY_INITIAL_VALUES;
    } else if (convertInitialValues) {
        initialValues = {
            ...settingsInitialValues,
            ...convertInitialValues,
            // Fresh number and dates; a duplicate also keeps the source's type/currency/RCM.
            // A converted quotation / order has no Place of Supply — start from the buyer's state.
            document: {
                ...settingsInitialValues.document,
                ...convertInitialValues.document,
                placeOfSupply: isInvoice ? convertInitialValues.buyer?.state || '' : '',
            },
            // The new document gets its own type's terms & notes, not the source document's.
            ...(convertInitialValues.additional && {
                additional: {
                    ...convertInitialValues.additional,
                    termsAndConditions: settingsInitialValues.additional.termsAndConditions,
                    notes: settingsInitialValues.additional.notes,
                },
            }),
        };
    } else {
        initialValues = settingsInitialValues;
    }

    const onSuccess = (id: string) => {
        if (documentType === 'INVOICE') {
            navigate(
                `/${paths.sales.index}/${paths.sales.invoices}/${paths.sales.invoicedetails.replace(':id', id)}`
            );
        } else if (documentType === 'SALES_ORDER') {
            navigate(
                `/${paths.sales.index}/${paths.sales.salesOrders}/${paths.sales.salesOrderDetails.replace(':id', id)}`
            );
        } else {
            navigate(
                `/${paths.sales.index}/${paths.sales.quotations}/${paths.sales.quotationDetails.replace(':id', id)}`
            );
        }
    };

    // Same as Invoicing: wait for everything the form needs (customers, next number, business
    // state, the document being edited / copied / converted, settings and the state list). If
    // loading the document fails, the form still opens instead of staying on the skeleton.
    if (isInitialLoading || settingsLoading || statesLoading) {
        return <CreateDocumentSkeleton />;
    }

    // The old Shipping field stays only on documents that already have shipping (new ones use
    // the freight line).
    const showShipping =
        Number(initialValues.additional.shippingCost) > 0 ||
        !!initialValues.additional.isShippingTaxable;

    return (
        <>
            <Flex justify="flex-end" className="mb-3">
                <Button icon={<SettingOutlined />} onClick={() => setSettingsOpen(true)}>
                    Settings
                </Button>
            </Flex>
            <SettingsDrawer
                open={settingsOpen}
                onClose={() => setSettingsOpen(false)}
                onSaved={handleSettingsSaved}
            />

            <Formik
                innerRef={formikRef}
                initialValues={initialValues}
                validationSchema={formSchema}
                enableReinitialize
                onSubmit={(values, { setFieldError, setFieldTouched }) => {
                    // Server-side field errors (e.g. duplicate customer phone) appear under the
                    // field itself and the field is scrolled into view.
                    const showFieldError = (field: string, message: string) => {
                        setFieldTouched(field, true, false);
                        setFieldError(field, message);
                        setTimeout(() => {
                            const input = document.querySelector<HTMLElement>(
                                `input[name="${field}"], textarea[name="${field}"]`
                            );
                            input?.focus();
                            input?.scrollIntoView({ behavior: 'smooth', block: 'center' });
                        }, 100);
                    };
                    handleDocument(
                        values,
                        autoUpdateDocumentNumber,
                        (id: string) => {
                            const { termsAndConditions, notes, signature, removeSignature } =
                                values.additional;
                            // liveSettings: includes anything saved from the drawer on this page,
                            // so this write-back can't revert e.g. a new prefix.
                            // Edited Terms/Notes are saved for this document type only.
                            const savedText = liveSettings?.documentTexts?.[typeLabel];
                            if (
                                liveSettings &&
                                (termsAndConditions !== savedText?.termsAndConditions ||
                                    notes !== savedText?.notes ||
                                    signature ||
                                    removeSignature)
                            ) {
                                saveSettings(
                                    splitSettingsValues({
                                        ...liveSettings,
                                        documentTexts: {
                                            ...liveSettings.documentTexts,
                                            [typeLabel]: {
                                                termsAndConditions: termsAndConditions ?? '',
                                                notes: notes ?? '',
                                            },
                                        },
                                        signature,
                                        removeSignature,
                                    }),
                                    { silent: true }
                                );
                            }
                            onSuccess(id);
                        },
                        showFieldError
                    );
                }}
            >
                {({ handleSubmit, setFieldValue, setFieldTouched, values }) => (
                    <Form
                        className="w-full"
                        onKeyDown={(e: React.KeyboardEvent<HTMLFormElement>) => {
                            if (e.key !== 'Enter') return;
                            if ((e.target as HTMLElement).tagName === 'TEXTAREA') return;
                            if ((e.target as HTMLElement).isContentEditable) return;
                            e.preventDefault();
                            const all = Array.from(
                                e.currentTarget.querySelectorAll<HTMLElement>(
                                    'input:not([disabled]):not([type="hidden"]), .ant-select-selector'
                                )
                            ).filter(el => !el.closest('.ant-select-disabled'));
                            const active = document.activeElement as HTMLElement;
                            let idx = all.indexOf(active);
                            if (idx === -1) {
                                const parent = active?.closest<HTMLElement>('.ant-select-selector');
                                if (parent) idx = all.indexOf(parent);
                            }
                            if (idx > -1 && idx < all.length - 1) all[idx + 1].focus();
                        }}
                    >
                        <Flex className="w-full bg-[#fafafa] rounded-2xl sm:rounded-3xl p-3 sm:p-6 lg:p-10">
                            <Flex
                                vertical
                                gap={30}
                                className="w-full bg-white rounded-2xl sm:rounded-3xl p-4 sm:p-8 lg:p-14 shadow-md"
                            >
                                {/* Header */}
                                <Flex vertical gap={16}>
                                    <Flex justify="space-between" align="center" wrap gap={12}>
                                        <Typography.Text className="text-2xl sm:text-3xl lg:text-4xl font-bold">
                                            {isEditMode
                                                ? `Edit ${config.title}`
                                                : `Create ${config.title}`}
                                        </Typography.Text>
                                        <Flex align="center" gap={16} wrap>
                                            {isInvoice && (
                                                <Flex align="center" gap={8}>
                                                    <Switch
                                                        checked={!!values.document.isCashSale}
                                                        onChange={checked => {
                                                            setFieldValue(
                                                                'document.isCashSale',
                                                                checked
                                                            );
                                                            if (checked) {
                                                                setFieldValue(
                                                                    'buyer.saveCustomer',
                                                                    false
                                                                );
                                                                setFieldValue(
                                                                    'additional.paymentMode',
                                                                    'CASH'
                                                                );
                                                            } else {
                                                                setFieldValue(
                                                                    'additional.amountPaid',
                                                                    ''
                                                                );
                                                            }
                                                        }}
                                                    />
                                                    <Typography.Text>Cash Sale</Typography.Text>
                                                </Flex>
                                            )}
                                            {/* "Label: input" on one line, built by hand (TextInput only
                                                stacks its label above the input) — same as Invoicing. */}
                                            {values.document.currency &&
                                                values.document.currency !== 'INR' && (
                                                    <Flex
                                                        align="center"
                                                        gap={6}
                                                        className="w-full sm:w-auto sm:shrink-0 relative"
                                                    >
                                                        <Typography.Text className="!m-0 whitespace-nowrap text-sm text-gray-700">
                                                            <span className="text-red-500">*</span>{' '}
                                                            Conversion Rate:
                                                        </Typography.Text>
                                                        <TextInput
                                                            name="document.exchangeRate"
                                                            type="text"
                                                            placeholder="Enter conversion rate"
                                                            allowedInputKeys={value => {
                                                                let filtered = value
                                                                    .replace(/[^0-9.]/g, '')
                                                                    .replace(/(\..*?)\..*/g, '$1');
                                                                if (filtered === '.')
                                                                    filtered = '0.';
                                                                const [intPart, decPart] =
                                                                    filtered.split('.');
                                                                const cappedIntPart = intPart.slice(
                                                                    0,
                                                                    6
                                                                );
                                                                filtered =
                                                                    decPart !== undefined
                                                                        ? `${cappedIntPart}.${decPart.slice(0, 2)}`
                                                                        : cappedIntPart;
                                                                return filtered;
                                                            }}
                                                            formItemClass="!mb-0 min-w-0 flex-1 sm:!w-32 sm:flex-none [&_.ant-form-item-explain]:absolute [&_.ant-form-item-explain]:top-full [&_.ant-form-item-explain]:left-0 [&_.ant-form-item-explain]:z-10 [&_.ant-form-item-explain]:w-full [&_.ant-form-item-explain]:whitespace-normal"
                                                            classes="!w-full"
                                                        />
                                                    </Flex>
                                                )}
                                            <Flex
                                                align="center"
                                                gap={6}
                                                className="w-full sm:w-auto sm:shrink-0"
                                            >
                                                <Typography.Text className="!m-0 whitespace-nowrap text-sm text-gray-700">
                                                    <span className="text-red-500">*</span>{' '}
                                                    Currency:
                                                </Typography.Text>
                                                <Select
                                                    value={values.document.currency || 'INR'}
                                                    onChange={val => {
                                                        setFieldValue('document.currency', val);
                                                        if (
                                                            val !== 'INR' &&
                                                            !values.document.exchangeRate
                                                        ) {
                                                            setFieldValue(
                                                                'document.exchangeRate',
                                                                '1'
                                                            );
                                                        }
                                                    }}
                                                    options={CURRENCY_OPTIONS}
                                                    className="min-w-0 flex-1 sm:!w-48 sm:flex-none"
                                                    showSearch
                                                    filterOption={(input, option) =>
                                                        String(option?.label ?? '')
                                                            .toLowerCase()
                                                            .includes(input.toLowerCase())
                                                    }
                                                />
                                            </Flex>
                                        </Flex>
                                    </Flex>
                                    {/* Only invoices can be international (same as Invoicing):
                                        quotations and sales orders are always domestic. */}
                                    {isInvoice && (
                                        <Flex justify="center">
                                            <Segmented
                                                block
                                                value={transactionType}
                                                onChange={val => {
                                                    setTransactionType(
                                                        val as 'DOMESTIC' | 'INTERNATIONAL'
                                                    );
                                                    setFieldValue('document.type', val);
                                                    // Domestic/International tax rates aren't compatible codes
                                                    // (e.g. '18' vs 'EXEMPTED') — reset line items' tax rate on switch.
                                                    setFieldValue(
                                                        'items',
                                                        values.items.map(item => ({
                                                            ...item,
                                                            taxRate:
                                                                val === 'INTERNATIONAL'
                                                                    ? 'EXPORT_0'
                                                                    : '0',
                                                        }))
                                                    );
                                                    if (val === 'DOMESTIC') {
                                                        setFieldValue('document.currency', 'INR');
                                                        setFieldValue('document.exchangeRate', '');
                                                    } else if (
                                                        values.document.currency &&
                                                        values.document.currency !== 'INR' &&
                                                        !values.document.exchangeRate
                                                    ) {
                                                        setFieldValue('document.exchangeRate', '1');
                                                    }
                                                }}
                                                options={[
                                                    { label: 'Domestic', value: 'DOMESTIC' },
                                                    {
                                                        label: 'International',
                                                        value: 'INTERNATIONAL',
                                                    },
                                                ]}
                                                className="w-full max-w-[400px] !rounded-full !bg-[#fafafa] !px-1 sm:!px-2 !py-1 my-2
                                            [&_.ant-segmented-item]:rounded-full
                                            [&_.ant-segmented-item]:text-sm sm:[&_.ant-segmented-item]:text-base
                                            [&_.ant-segmented-item]:py-1
                                            [&_.ant-segmented-item]:px-2 sm:[&_.ant-segmented-item]:px-4
                                            [&_.ant-segmented-item-selected]:text-brandColor
                                            [&_.ant-segmented-item-selected]:font-semibold
                                            [&_.ant-segmented-thumb]:rounded-full"
                                            />
                                        </Flex>
                                    )}
                                </Flex>

                                {/* Buyer + Document Details */}
                                <Flex gap={24} className="flex-col xl:flex-row">
                                    <BuyerDetailsForm
                                        customers={customers}
                                        isLoading={isSubmitting}
                                        stateOptions={stateOptions}
                                    />
                                    <DocumentDetailsForm
                                        sectionTitle={config.sectionTitle}
                                        numberLabel={config.numberLabel}
                                        numberPlaceholder={config.numberPlaceholder}
                                        dateLabel={config.dateLabel}
                                        dueDateLabel={config.dueDateLabel}
                                        autoUpdateDocNumber={autoUpdateDocumentNumber}
                                        hidePaymentMode={documentType === 'QUOTATION'}
                                        isEditMode={isEditMode}
                                        isInvoice={isInvoice}
                                        defaultDueDays={liveSettings?.defaultDueDays ?? 14}
                                        stateOptions={stateOptions}
                                    />
                                </Flex>

                                {/* Items Table */}
                                <ItemsTable defaultTaxRate={defaultTaxRate} />

                                {/* Additional Info + Summary */}
                                <Flex gap={24} className="flex-col xl:flex-row">
                                    <AdditionalInfoForm
                                        signatureUrl={settings?.signatureUrl ?? null}
                                    />
                                    <SummarySection
                                        businessState={businessState}
                                        isInvoice={isInvoice}
                                        showShipping={showShipping}
                                    />
                                </Flex>

                                {/* Action Buttons */}
                                <Flex justify="flex-end" wrap gap={12} className="pt-2">
                                    <Button
                                        size="large"
                                        className="w-full sm:w-auto"
                                        onClick={() => navigate(-1)}
                                    >
                                        Cancel
                                    </Button>
                                    <Button
                                        type="primary"
                                        danger
                                        size="large"
                                        className="w-full sm:w-auto"
                                        loading={isSubmitting}
                                        icon={<ArrowRightOutlined />}
                                        iconPosition="end"
                                        onClick={() =>
                                            handleFormSubmitWithAutoFocus(
                                                handleSubmit,
                                                setFieldTouched,
                                                values
                                            )
                                        }
                                    >
                                        {isEditMode ? config.updateLabel : config.submitLabel}
                                    </Button>
                                </Flex>
                            </Flex>
                        </Flex>
                    </Form>
                )}
            </Formik>
        </>
    );
};

export default CreateDocument;
