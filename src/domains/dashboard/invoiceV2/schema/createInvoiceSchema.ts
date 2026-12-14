import dayjs from 'dayjs';
import * as Yup from 'yup';

import {
    DEFAULT_QUANTITY_DECIMALS,
    FREIGHT_GST_OPTIONS,
    QUANTITY_DECIMALS,
    UNIT_OPTIONS,
} from '../constants/createInvoice';
import { CASH_LIMIT_MESSAGE, exceedsCashLimit } from '../utils/cashLimit';
import {
    DOCUMENT_NUMBER_CHARS,
    DOCUMENT_NUMBER_CHARS_MESSAGE,
    MAX_DOCUMENT_NUMBER_LENGTH,
} from '../utils/documentNumber';
import { gstinMatchesState, isValidGstinChecksum } from '../utils/gstin';
import { getGstinStateMismatch } from '../utils/gstStateCodes';
import { calcTotal } from '../utils/invoiceCalculations';
import { withLetterRequired, withNoPlaceholder, withSpaceValidation } from '../utils/yupHelpers';

// Quotations don't ask for Place of Supply; invoices add that rule on top (see below).
export const createQuotationSchema = Yup.object({
    buyer: Yup.object({
        name: withLetterRequired(
            withSpaceValidation(
                Yup.string().when('$invoice.isCashSale', {
                    is: true,
                    then: schema => schema.optional(),
                    otherwise: schema =>
                        schema
                            .required('Please enter the customer name')
                            .min(3, 'Customer name must be at least 3 characters')
                            .max(50, 'Customer name cannot exceed 50 characters'),
                }),
                'Customer name'
            ),
            'Customer name'
        ),

        gstNumber: Yup.string().optional(),

        address: withLetterRequired(
            withSpaceValidation(
                Yup.string().when('$invoice.isCashSale', {
                    is: true,
                    then: schema => schema.optional(),
                    otherwise: schema =>
                        schema
                            .required('Please enter the customer address')
                            .min(3, 'Customer address must be at least 3 characters')
                            .max(100, 'Customer address cannot exceed 100 characters'),
                }),
                'Customer address'
            ),
            'Address'
        ),

        city: withLetterRequired(
            withSpaceValidation(
                Yup.string().when('$invoice.isCashSale', {
                    is: true,
                    then: schema => schema.optional(),
                    otherwise: schema =>
                        schema
                            .required('Please enter the city name')
                            .min(3, 'City name must be at least 3 characters')
                            .max(50, 'City name cannot exceed 50 characters'),
                }),
                'City name'
            ),
            'City name'
        ),

        state: Yup.string().when('$invoice.isCashSale', {
            is: true,
            then: schema => schema.optional(),
            otherwise: schema =>
                schema
                    .required('Please enter the state')
                    .max(50, 'State cannot exceed 50 characters'),
        }),

        country: Yup.string().optional(),

        pincode: Yup.string().optional(),

        email: Yup.string().optional().email('Please enter a valid email'),

        phoneNumber: Yup.string().when(
            ['$invoice.isCashSale', '$invoice.type'],
            ([isCashSale, invoiceType], schema) => {
                if (isCashSale) return schema.optional();
                const required = schema.required('Please enter the customer mobile number');
                // Export (INTERNATIONAL) customers: international format — optional "+",
                // then 6-15 digits (E.164 length), spaces allowed while typing.
                if (invoiceType === 'INTERNATIONAL') {
                    return required.test(
                        'international-phone',
                        'Please enter a valid international number, e.g. +971 50 123 4567',
                        value => /^\+?[0-9]{6,15}$/.test((value ?? '').replace(/\s+/g, ''))
                    );
                }
                return required.matches(
                    /^[0-9]{10}$/,
                    'Please enter a valid 10-digit mobile number'
                );
            }
        ),

        saveCustomer: Yup.boolean(),
    }),

    invoice: Yup.object({
        type: Yup.string().oneOf(['DOMESTIC', 'INTERNATIONAL']).required(),

        isCashSale: Yup.boolean().optional(),

        isReverseCharge: Yup.boolean().optional(),

        reverseChargeCategory: Yup.string().optional().nullable(),

        placeOfSupply: Yup.string().optional().nullable(),

        invoicePrefix: Yup.string().required('Prefix is required'),

        invoiceNumber: Yup.string()
            .required('Please enter the invoice number')
            .matches(/^[^\s].*$/, 'Invoice number cannot start with whitespace'),

        currency: Yup.string().when('type', {
            is: 'INTERNATIONAL',
            then: schema => schema.required('Please select the Currency'),
            otherwise: schema => schema.optional(),
        }),

        // Only required when billing in a foreign currency — matches Peko-AE's conversionRate pattern.
        exchangeRate: Yup.string().when('currency', {
            is: (currency: string) => !!currency && currency !== 'INR',
            then: schema =>
                schema
                    .required('Please enter the exchange rate')
                    .test(
                        'more-than-zero',
                        'Exchange rate must be greater than 0',
                        value => !!value && Number(value) > 0
                    ),
            otherwise: schema => schema.optional(),
        }),

        invoiceDate: Yup.string()
            .required('Please select the invoice date')
            .matches(/^\d{4}-\d{2}-\d{2}$/, 'Invoice date must be in YYYY-MM-DD format')
            .test(
                'not-in-future',
                'Invoice date cannot be in the future',
                v => !v || v <= dayjs().format('YYYY-MM-DD')
            ),

        dueDate: Yup.string()
            .test(
                'required-unless-credit-note',
                'Please select the due date',
                function requireDueDate(dueDate) {
                    // A credit note isn't a payment demand — no due date (Rule 53(1A)).
                    const root = this.from?.[this.from.length - 1]?.value;
                    return !!root?.creditNote || !!dueDate;
                }
            )
            .test(
                'on-or-after-invoice-date',
                'Due date cannot be before invoice date',
                function validateDueDate(dueDate) {
                    const { invoiceDate } = this.parent;
                    if (!invoiceDate || !dueDate) return true;
                    return dueDate >= invoiceDate;
                }
            ),

        dateOfSupply: Yup.string()
            .optional()
            .nullable()
            .test('date-of-supply-format', 'Date of supply must be in YYYY-MM-DD format', v => {
                if (!v) return true;
                return /^\d{4}-\d{2}-\d{2}$/.test(v);
            }),
    }),

    items: Yup.array()
        .of(
            Yup.object({
                name: withLetterRequired(
                    withSpaceValidation(
                        Yup.string().required('Please enter an item title'),

                        'Title'
                    ),
                    'Title'
                ).min(3, 'Title must be at least 3 characters'),

                hsn: Yup.string().test(
                    'hsn-validation',
                    'HSN code must be 2, 4, 6, or 8 numeric digits',
                    v => {
                        if (!v) return true;
                        return /^\d+$/.test(v) && [2, 4, 6, 8].includes(v.length);
                    }
                ),

                quantity: Yup.number()
                    .typeError('Quantity must be a number')
                    .required('Please enter the quantity')
                    .moreThan(0, 'Quantity must be greater than 0')
                    // Precision depends on the row's unit (3 for Kg/Ltr/Mtr/Hr, 2 otherwise).
                    // Extra digits show an error — the value is never rounded or cut off.
                    .test('quantity-decimals', function quantityDecimals(value) {
                        if (value == null) return true;
                        const unit = String(this.parent?.unit ?? '')
                            .trim()
                            .toLowerCase();
                        const decimals = QUANTITY_DECIMALS[unit] ?? DEFAULT_QUANTITY_DECIMALS;
                        if (new RegExp(`^\\d+(\\.\\d{1,${decimals}})?$`).test(String(value))) {
                            return true;
                        }
                        const unitLabel =
                            UNIT_OPTIONS.find(u => u.value === unit)?.label ??
                            this.parent?.unit ??
                            '';
                        return this.createError({
                            message: `Quantity allows up to ${decimals} decimals${unitLabel ? ` for ${unitLabel}` : ''}`,
                        });
                    }),

                unit: Yup.string().required('Please select the unit'),

                unitPrice: Yup.number()
                    .typeError('Price must be a number')
                    .required('Please enter the price')
                    .moreThan(0, 'Price must be greater than zero')
                    .test(
                        'max-two-decimals',
                        'Price can have at most 2 decimal places',
                        (_, ctx) => !/\.\d{3,}$/.test(String(ctx.originalValue ?? ''))
                    ),

                discount: Yup.number()
                    .transform((value, originalValue) =>
                        originalValue === '' || originalValue === null ? undefined : value
                    )
                    .typeError('Discount must be a number')
                    .min(0, 'Discount must be 0 or more')
                    .max(100, 'Discount must be at most 100'),

                taxRate: Yup.string().required('Please select the GST tax rate'),
            })
        )
        .min(1, 'Please add at least one item'),

    // Freight line — one unit, GST on top at 0/5/18/40%. null = no freight.
    freight: Yup.object({
        description: withSpaceValidation(
            Yup.string()
                .required('Please enter the freight description')
                .max(100, 'Description cannot exceed 100 characters'),
            'Description'
        ),
        sac: Yup.string().test('sac-validation', 'SAC must be 2, 4, 6 or 8 digits', v => {
            if (!v) return true;
            return /^\d+$/.test(v) && [2, 4, 6, 8].includes(v.length);
        }),
        amount: Yup.number()
            .typeError('Freight amount must be a number')
            .required('Please enter the freight amount')
            .moreThan(0, 'Freight amount must be more than 0')
            .test(
                'max-two-decimals',
                'Amount can have at most 2 decimal places',
                (_, ctx) => !/\.\d{3,}$/.test(String(ctx.originalValue ?? ''))
            ),
        taxRate: Yup.string()
            .required('Please select the freight GST')
            .oneOf(
                FREIGHT_GST_OPTIONS.map(o => o.value),
                'Freight GST must be 0%, 5%, 18% or 40%'
            ),
        reverseCharge: Yup.boolean().optional(),
    })
        .nullable()
        .optional()
        .default(null),

    additional: Yup.object({
        termsAndConditions: withNoPlaceholder(Yup.string().optional()),
        notes: withNoPlaceholder(Yup.string().optional()),

        isShippingTaxable: Yup.boolean().optional(),

        shippingCost: Yup.number()
            .transform((_value, originalValue) => {
                if (originalValue === '' || originalValue === null || originalValue === undefined) {
                    return undefined;
                }
                const parsed = Number(originalValue);
                return Number.isFinite(parsed) ? parsed : undefined;
            })
            .nullable()
            .optional()
            .min(0, 'Shipping must be 0 or more'),

        amountPaid: Yup.number()
            .transform((_value, originalValue) => {
                if (originalValue === '' || originalValue === null || originalValue === undefined) {
                    return undefined;
                }
                const parsed = Number(originalValue);
                return Number.isFinite(parsed) ? parsed : undefined;
            })
            .nullable()
            .optional()
            .min(0, 'Amount paid must be 0 or more'),

        paymentMode: Yup.string().optional(),
    }),

    creditNote: Yup.lazy(value =>
        value
            ? Yup.object({
                  reason: Yup.string().required('Please select a reason'),
                  reasonDetail: Yup.string().optional(),
              })
            : Yup.mixed().optional()
    ),
}).test('cross-field-validations', '', function validateCrossFields(values) {
    const errors: Yup.ValidationError[] = [];
    const invoiceType = values?.invoice?.type;
    const isCashSale = !!values?.invoice?.isCashSale;

    if (!isCashSale && invoiceType === 'INTERNATIONAL' && !values?.buyer?.country) {
        errors.push(
            this.createError({ path: 'buyer.country', message: 'Please select the country' })
        );
    }

    if (!isCashSale && invoiceType === 'DOMESTIC') {
        if (values?.buyer?.gstNumber) {
            if (values.buyer.gstNumber.length !== 15) {
                errors.push(
                    this.createError({
                        path: 'buyer.gstNumber',
                        message: 'GSTIN must be 15 characters',
                    })
                );
            } else if (
                !/^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z]{1}[1-9A-Z]{1}Z[0-9A-Z]{1}$/.test(
                    values.buyer.gstNumber
                )
            ) {
                errors.push(
                    this.createError({
                        path: 'buyer.gstNumber',
                        message: 'Please enter a valid GST number',
                    })
                );
            } else if (!isValidGstinChecksum(values.buyer.gstNumber)) {
                errors.push(
                    this.createError({
                        path: 'buyer.gstNumber',
                        message: 'This GSTIN is not valid (check digit does not match)',
                    })
                );
            } else if (!gstinMatchesState(values.buyer.gstNumber, values.buyer.state)) {
                errors.push(
                    this.createError({
                        path: 'buyer.gstNumber',
                        message: `GSTIN state code ${values.buyer.gstNumber.slice(0, 2)} does not match ${values.buyer.state}`,
                    })
                );
            } else if (!values?.creditNote) {
                // The GSTIN's first 2 digits are the buyer's state code.
                const mismatch = getGstinStateMismatch(values.buyer.gstNumber, values.buyer.state);
                if (mismatch) {
                    errors.push(this.createError({ path: 'buyer.state', message: mismatch }));
                }
            }
        } else if (!values?.creditNote) {
            // GSTIN is mandatory on domestic invoices (Rule 46(e)). Credit notes are exempt —
            // their buyer is locked to the linked invoice's.
            errors.push(
                this.createError({ path: 'buyer.gstNumber', message: 'Please enter the GSTIN' })
            );
        }

        if (!values?.buyer?.pincode) {
            errors.push(
                this.createError({ path: 'buyer.pincode', message: 'Please enter the PIN code' })
            );
        } else if (!/^[0-9]{6}$/.test(values.buyer.pincode)) {
            errors.push(
                this.createError({
                    path: 'buyer.pincode',
                    message: 'PIN code must be exactly 6 digits',
                })
            );
        }
    }

    // Reverse charge (Sec 9(3)/9(4)): a category, at least one RCM line, and RCM lines are
    // GST-exclusive. A credit note takes all of this from its invoice.
    const isReverseCharge =
        invoiceType === 'DOMESTIC' && !!values?.invoice?.isReverseCharge && !values?.creditNote;
    if (isReverseCharge) {
        if (!values?.invoice?.reverseChargeCategory) {
            errors.push(
                this.createError({
                    path: 'invoice.reverseChargeCategory',
                    message: 'Please select the reverse charge category',
                })
            );
        }
        const lineItems = (values?.items ?? []) as { reverseCharge?: boolean; taxMode?: string }[];
        if (!lineItems.some(item => item.reverseCharge) && !values?.freight?.reverseCharge) {
            errors.push(
                this.createError({
                    path: 'invoice.isReverseCharge',
                    message: 'Mark at least one line as RCM, or turn reverse charge off',
                })
            );
        }
        lineItems.forEach((item, index) => {
            if (item.reverseCharge && item.taxMode === 'Inclusive') {
                errors.push(
                    this.createError({
                        path: `items[${index}].taxMode`,
                        message: 'Reverse charge lines use Exclusive tax type',
                    })
                );
            }
        });
    }

    const amountPaid = values?.additional?.amountPaid;
    if (amountPaid != null && amountPaid > 0) {
        const total = parseFloat(
            calcTotal(
                (values?.items ?? []) as any,
                String(values?.additional?.shippingCost ?? ''),
                {
                    taxable: invoiceType === 'DOMESTIC' && !!values?.additional?.isShippingTaxable,
                    freight: (values?.freight as any) ?? null,
                    reverseCharge: invoiceType === 'DOMESTIC' && !!values?.invoice?.isReverseCharge,
                }
            )
        );
        if (amountPaid > total) {
            errors.push(
                this.createError({
                    path: 'additional.amountPaid',
                    message: 'Amount Paid cannot be greater than the total',
                })
            );
        }
        // Sec 269ST: ₹2,00,000 or more in cash for one invoice is blocked (cash sale included —
        // it is always paid in cash).
        if (
            !values?.creditNote &&
            exceedsCashLimit(values?.additional?.paymentMode, amountPaid, values?.invoice?.currency)
        ) {
            errors.push(
                this.createError({ path: 'additional.amountPaid', message: CASH_LIMIT_MESSAGE })
            );
        }
    }

    if (errors.length > 0) {
        throw new Yup.ValidationError(errors);
    }
    return true;
});

// Rule 46(b): prefix + number is at most 16 characters of letters, digits, '-' and '/'.
// Applied to new documents only — in edit mode the number is locked and may be an older,
// longer one that must stay as issued.
export const withDocumentNumberRules = <T extends Yup.AnyObjectSchema>(schema: T): T =>
    schema.test('document-number-format', function validateDocumentNumber(values) {
        const prefix = String(values?.invoice?.invoicePrefix ?? '');
        const number = String(values?.invoice?.invoiceNumber ?? '');
        if (!DOCUMENT_NUMBER_CHARS.test(prefix)) {
            return this.createError({
                path: 'invoice.invoicePrefix',
                message: DOCUMENT_NUMBER_CHARS_MESSAGE,
            });
        }
        if (!DOCUMENT_NUMBER_CHARS.test(number)) {
            return this.createError({
                path: 'invoice.invoiceNumber',
                message: DOCUMENT_NUMBER_CHARS_MESSAGE,
            });
        }
        if ((prefix + number).length > MAX_DOCUMENT_NUMBER_LENGTH) {
            return this.createError({
                path: 'invoice.invoiceNumber',
                message: `Prefix + number can be at most ${MAX_DOCUMENT_NUMBER_LENGTH} characters`,
            });
        }
        return true;
    }) as T;

// Rule 46(n): every domestic invoice needs a Place of Supply — except a cash sale (optional)
// and a credit note (inherited from the linked invoice).
export const createInvoiceSchema = createQuotationSchema.test(
    'place-of-supply-required',
    'Please select the place of supply',
    function validatePlaceOfSupply(values) {
        const needsPlaceOfSupply =
            values?.invoice?.type === 'DOMESTIC' &&
            !values?.invoice?.isCashSale &&
            !values?.creditNote;
        if (!needsPlaceOfSupply || values?.invoice?.placeOfSupply) return true;
        return this.createError({
            path: 'invoice.placeOfSupply',
            message: 'Please select the place of supply',
        });
    }
);
