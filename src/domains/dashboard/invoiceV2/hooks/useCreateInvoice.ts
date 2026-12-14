/* eslint-disable @typescript-eslint/no-unused-vars */
import { useCallback, useEffect, useRef, useState } from 'react';

import { useSearchParams } from 'react-router-dom';

import { SuccessGenericResponse } from '@customtypes/general';
import { useAppDispatch } from '@src/hooks/hooks';
import { useAppSelector } from '@src/hooks/store';
import { showToast } from '@src/slices/apiSlice';

import { createCatalogItem } from '../api/catalog';
import {
    createInvoice,
    getAllCustomersForSelect,
    getInvoiceById,
    getNextInvoiceNumberApi,
    updateInvoice,
    type InvoiceFieldError,
} from '../api/invoices';
import { getProfileCompanyApi, getSettingsApi } from '../api/settings';
import { CreateInvoiceFormValues, CustomerOption, FreightValues } from '../types/createInvoice';
import { GetInvoiceByIdResponse } from '../types/invoice';
import { isInterStateSupply, supplierGstState } from '../utils/gstStateCodes';
import { calcDiscount, calcSubtotal, calcTax, calcTotal } from '../utils/invoiceCalculations';

// Saved freight → the form's freight row (amounts as strings); null when there is none.
const toFreightValues = (freight: GetInvoiceByIdResponse['freight']): FreightValues | null =>
    freight
        ? {
              description: freight.description || '',
              sac: freight.sac || '',
              amount: String(freight.amount ?? ''),
              taxRate: String(freight.taxRate ?? '18'),
              reverseCharge: !!freight.reverseCharge,
          }
        : null;

// Reverse charge as saved. Invoices from before per-line RCM (flag on, no category) open with
// every item marked RCM — that is what their declaration said — and the category to pick.
const reverseChargeFormFields = (data: GetInvoiceByIdResponse) => {
    const isLegacy = !!data.reverseCharge && !data.reverseChargeCategory;
    return {
        isReverseCharge: !!data.reverseCharge,
        reverseChargeCategory: data.reverseChargeCategory || '',
        itemReverseCharge: (item: GetInvoiceByIdResponse['items'][number]) =>
            isLegacy ? true : !!item.reverseCharge,
    };
};

const useCreateInvoice = (
    invoiceId?: string,
    documentType: 'INVOICE' | 'QUOTATION' = 'INVOICE'
) => {
    const [searchParams] = useSearchParams();
    const fromQuotationId = searchParams.get('fromQuotation') ?? undefined;
    // "Duplicate" row action: prefill a NEW invoice from an existing one.
    const duplicateFromId = searchParams.get('duplicateFrom') ?? undefined;
    const { id, role } = useAppSelector(state => state.reducer.auth);
    const dispatch = useAppDispatch();
    const [customers, setCustomers] = useState<CustomerOption[]>([]);
    const [editInitialValues, setEditInitialValues] = useState<CreateInvoiceFormValues | null>(
        null
    );
    const [nextInvoiceNumber, setNextInvoiceNumber] = useState<string>('');
    const [businessState, setBusinessState] = useState<string>('');
    const [businessCity, setBusinessCity] = useState<string>('');
    const [isInitialLoading, setIsInitialLoading] = useState(false);
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [autoAddToCatalog, setAutoAddToCatalog] = useState(false);

    const fetchBusinessState = useCallback(async () => {
        const company = await getProfileCompanyApi({ userId: id, userType: role });
        if (company) setBusinessState(supplierGstState(company.gstNumber, company.state));
    }, [id, role]);

    const fetchSettings = useCallback(async () => {
        const resp = await getSettingsApi({ userId: id, userType: role });
        if (resp && resp.data) {
            setAutoAddToCatalog(!!resp.data.autoAddToCatalog);
        }
    }, [id, role]);

    const fetchNextInvoiceNumber = useCallback(async () => {
        if (invoiceId) return;
        const data = await getNextInvoiceNumberApi({ userId: id, userType: role });
        if (data && data.nextNumber) setNextInvoiceNumber(String(data.nextNumber));
    }, [id, role, invoiceId]);

    const fetchCustomers = useCallback(async () => {
        const data: false | CustomerOption[] = await getAllCustomersForSelect({
            userId: id,
            userType: role,
        });
        if (!data) {
            dispatch(
                showToast({
                    description: 'Something went wrong while fetching customers.',
                    variant: 'error',
                })
            );
        } else {
            setCustomers(data);
        }
    }, [dispatch, id, role]);

    const fetchFromQuotation = useCallback(async () => {
        if (!fromQuotationId || invoiceId) return;
        const data = await getInvoiceById({
            userId: id,
            userType: role,
            invoiceId: fromQuotationId,
        });
        if (data) {
            // Only buyer + items + additional — invoice prefix/number come from settingsInitialValues in the page
            setEditInitialValues({
                buyer: {
                    customerId: data.customerId,
                    name: data.name,
                    gstNumber: data.gstNumber,
                    address: data.address,
                    city: data.city,
                    state: data.state,
                    country: data.country,
                    pincode: data.pincode,
                    email: data.email,
                    phoneNumber: data.phoneNumber,
                    saveCustomer: false,
                },
                items: data.items,
                freight: toFreightValues(data.freight),
                additional: {
                    termsAndConditions: data.termsAndConditions,
                    notes: data.notes,
                    shippingCost: data.shippingCost,
                    isShippingTaxable: !!data.shippingTaxable,
                    amountPaid: data.amountPaid ?? '0',
                    paymentMode: data.paymentMode,
                },
            } as any);
        }
    }, [fromQuotationId, invoiceId, id, role]);

    const fetchDuplicateSource = useCallback(async () => {
        if (!duplicateFromId || invoiceId || fromQuotationId) return;
        const data = await getInvoiceById({
            userId: id,
            userType: role,
            invoiceId: duplicateFromId,
        });
        if (!data) {
            dispatch(
                showToast({ description: 'Failed to load invoice to duplicate.', variant: 'error' })
            );
            return;
        }
        // Copies buyer, items, freight, reverse charge, terms and currency. The invoice number and
        // dates come fresh from settings (merged in the page), and nothing is marked as paid.
        const duplicateRc = reverseChargeFormFields(data);
        setEditInitialValues({
            buyer: {
                customerId: data.customerId,
                name: data.name,
                gstNumber: data.gstNumber,
                address: data.address,
                city: data.city,
                state: data.state,
                country: data.country,
                pincode: data.pincode,
                email: data.email,
                phoneNumber: data.phoneNumber,
                saveCustomer: false,
            },
            invoice: {
                type: data.invoiceType as 'DOMESTIC' | 'INTERNATIONAL',
                currency: data.currency,
                exchangeRate: data.conversionRate ? String(data.conversionRate) : '',
                isCashSale: !!data.cashSale,
                isReverseCharge: duplicateRc.isReverseCharge,
                reverseChargeCategory: duplicateRc.reverseChargeCategory,
            },
            // As-entered figures (not the INR-converted ones) so a foreign-currency copy isn't
            // converted twice on save — same rule as edit.
            items: data.items.map(item => ({
                ...item,
                unitPrice: item.originalUnitPrice ?? item.unitPrice,
                netAmount: item.originalNetAmount ?? item.netAmount,
                reverseCharge: duplicateRc.itemReverseCharge(item),
            })),
            freight: toFreightValues(data.freight),
            additional: {
                termsAndConditions: data.termsAndConditions,
                notes: data.notes,
                shippingCost: data.shippingCost,
                amountPaid: '',
                paymentMode: data.paymentMode,
                signature: null,
                removeSignature: false,
            },
        } as any);
    }, [duplicateFromId, fromQuotationId, invoiceId, id, role, dispatch]);

    const fetchInvoice = useCallback(async () => {
        if (!invoiceId) return;
        const data = await getInvoiceById({ userId: id, userType: role, invoiceId });
        if (!data) {
            dispatch(showToast({ description: 'Failed to load invoice.', variant: 'error' }));
        } else {
            const editRc = reverseChargeFormFields(data);
            setEditInitialValues({
                buyer: {
                    customerId: data.customerId,
                    name: data.name,
                    gstNumber: data.gstNumber,
                    address: data.address,
                    city: data.city,
                    state: data.state,
                    country: data.country,
                    pincode: data.pincode,
                    email: data.email,
                    phoneNumber: data.phoneNumber,
                    saveCustomer: false,
                },
                invoice: {
                    type: data.invoiceType as 'DOMESTIC' | 'INTERNATIONAL',
                    invoicePrefix: data.prefix || '',
                    invoiceNumber: data.invoiceNumber,
                    currency: data.currency,
                    exchangeRate: data.conversionRate ? String(data.conversionRate) : '',
                    invoiceDate: data.invoiceDate,
                    dueDate: data.dueDate,
                    dateOfSupply: data.dateOfSupply || '',
                    isCashSale: !!data.cashSale,
                    isReverseCharge: editRc.isReverseCharge,
                    reverseChargeCategory: editRc.reverseChargeCategory,
                    // Invoices saved before Place of Supply existed start from the buyer's state.
                    placeOfSupply:
                        data.placeOfSupply ||
                        (data.invoiceType === 'DOMESTIC' && !data.cashSale ? data.state : '') ||
                        '',
                },
                // originalUnitPrice/originalNetAmount hold the as-entered foreign-currency
                // figures for a non-INR invoice — unitPrice/netAmount are the INR-equivalent
                // recomputed server-side. Editing must reload the as-entered figures, not the
                // converted ones (which would otherwise get converted a second time on save).
                items: data.items.map(item => ({
                    ...item,
                    unitPrice: item.originalUnitPrice ?? item.unitPrice,
                    netAmount: item.originalNetAmount ?? item.netAmount,
                    reverseCharge: editRc.itemReverseCharge(item),
                })),
                freight: toFreightValues(data.freight),
                additional: {
                    termsAndConditions: data.termsAndConditions,
                    notes: data.notes,
                    shippingCost: data.shippingCost,
                    isShippingTaxable: !!data.shippingTaxable,
                    amountPaid: data.originalAmountPaid ?? data.amountPaid,
                    paymentMode: data.paymentMode,
                    signature: null,
                    removeSignature: false,
                },
            });
        }
    }, [invoiceId, id, role, dispatch]);

    const buildPayload = useCallback(
        (payload: CreateInvoiceFormValues, autoUpdateDocumentNumber: boolean) => {
            const {
                type: invoiceType,
                invoicePrefix: prefix,
                exchangeRate,
                ...invoiceRest
            } = payload.invoice;
            // Rule 46(n): only domestic invoices carry a Place of Supply (not quotations).
            const placeOfSupply =
                invoiceType === 'DOMESTIC' && documentType === 'INVOICE'
                    ? invoiceRest.placeOfSupply || null
                    : null;
            const isInterState =
                invoiceType === 'DOMESTIC' &&
                isInterStateSupply(businessState, placeOfSupply, payload.buyer.state);
            let taxType: 'Intra-State' | 'Inter-State' | null = null;
            if (invoiceType !== 'INTERNATIONAL') {
                taxType = isInterState ? 'Inter-State' : 'Intra-State';
            }
            const { signature, removeSignature, ...additionalRest } = payload.additional;
            const isShippingTaxable =
                invoiceType === 'DOMESTIC' && !!additionalRest.isShippingTaxable;
            // Reverse charge: invoices only (never quotations); RCM lines' GST isn't charged.
            const isReverseCharge =
                invoiceType === 'DOMESTIC' &&
                documentType === 'INVOICE' &&
                !!invoiceRest.isReverseCharge;
            const freight =
                invoiceType === 'DOMESTIC' && payload.freight
                    ? {
                          description: payload.freight.description.trim(),
                          sac: payload.freight.sac,
                          amount: Number(payload.freight.amount) || 0,
                          taxRate: Number(payload.freight.taxRate) || 0,
                          reverseCharge: isReverseCharge && !!payload.freight.reverseCharge,
                      }
                    : null;
            const shippingOptions = {
                taxable: isShippingTaxable,
                freight: payload.freight ?? null,
                reverseCharge: isReverseCharge,
            };
            return {
                userId: id,
                userType: role,
                ...payload.buyer,
                invoiceType,
                prefix,
                ...invoiceRest,
                conversionRate: exchangeRate ? parseFloat(exchangeRate) : undefined,
                ...(fromQuotationId && { fromQuotationId }),
                invoiceNumber: String(invoiceRest.invoiceNumber),
                dateOfSupply: invoiceRest.dateOfSupply || null,
                placeOfSupply,
                isReverseCharge,
                reverseChargeCategory: isReverseCharge
                    ? invoiceRest.reverseChargeCategory || null
                    : null,
                freight,
                items: payload.items.map(item => ({
                    ...item,
                    reverseCharge: isReverseCharge && !!item.reverseCharge,
                    hsn: item.hsn,
                    discount: item.discount || '0',
                    taxRate: item.taxRate,
                    quantity: item.quantity,
                    unitPrice: item.unitPrice,
                })),
                ...additionalRest,
                isShippingTaxable,
                subtotal: calcSubtotal(payload.items),
                discount: calcDiscount(payload.items),
                tax: calcTax(payload.items, payload.additional.shippingCost, shippingOptions),
                totalAmount: calcTotal(
                    payload.items,
                    payload.additional.shippingCost,
                    shippingOptions
                ),
                taxType,
                documentType,
                autoUpdateDocumentNumber: Boolean(autoUpdateDocumentNumber),
            };
        },
        [id, role, businessState, documentType, fromQuotationId]
    );

    // One key per visit to the create page, sent with every save attempt: if a save went through
    // but its reply was lost (timeout), saving again returns that document instead of a duplicate.
    const clientRequestIdRef = useRef<string>(crypto.randomUUID());

    const handleInvoice = useCallback(
        async (
            payload: CreateInvoiceFormValues,
            autoUpdateDocumentNumber: boolean,
            onSuccess?: (id: string) => void,
            onFieldError?: (field: string, message: string) => void
        ) => {
            setIsSubmitting(true);
            const builtPayload = buildPayload(payload, autoUpdateDocumentNumber);
            const docLabel = documentType === 'QUOTATION' ? 'Quotation' : 'Invoice';
            const resp:
                | false
                | InvoiceFieldError
                | SuccessGenericResponse<{
                      id?: string;
                      field?: string;
                      alreadySaved?: boolean;
                  }> = invoiceId
                ? await updateInvoice({ ...builtPayload, invoiceId })
                : await createInvoice({
                      ...builtPayload,
                      clientRequestId: clientRequestIdRef.current,
                  });

            if (resp === false) {
                // Create: false only means no answer (timeout / network); the save may still
                // have gone through, and saving again is safe thanks to the key above.
                // (Update returns false for any error, whose message the API client already
                // showed, so nothing more to say there.)
                if (!invoiceId) {
                    dispatch(
                        showToast({
                            description: `We couldn't confirm the ${docLabel.toLowerCase()} was saved. Saving again is safe: it won't create a duplicate.`,
                            variant: 'warning',
                        })
                    );
                }
            } else if ('fieldError' in resp) {
                // Server rejected a specific buyer field (e.g. duplicate phone/email when saving
                // the customer): show it under that input. The toast is already shown globally.
                const { field, message } = resp.fieldError;
                onFieldError?.(`buyer.${field}`, message);
            } else if (resp.status && resp.data?.alreadySaved) {
                // A retry of a save that had already gone through: open the saved document.
                dispatch(
                    showToast({
                        description: `This ${docLabel.toLowerCase()} was already saved.`,
                        variant: 'success',
                    })
                );
                onSuccess?.(resp.data?.id ?? '');
            } else if (resp.status) {
                dispatch(
                    showToast({
                        description: invoiceId
                            ? `${docLabel} updated successfully`
                            : `${docLabel} generated successfully`,
                        variant: 'success',
                    })
                );
                // Auto-add manually entered items to catalog (only on create, not edit)
                if (!invoiceId && autoAddToCatalog) {
                    payload.items
                        .filter(item => !item.productId && item.name)
                        .forEach(item => {
                            createCatalogItem({
                                userId: id,
                                userType: role,
                                name: item.name,
                                description: '',
                                hsnCode: item.hsn || undefined,
                                unitPrice: item.unitPrice || '0',
                                gstPercent: item.taxRate || '0',
                            });
                        });
                }
                onSuccess?.(resp.data?.id ?? invoiceId ?? '');
            } else if (resp.data?.field && onFieldError) {
                // The server's message is already shown as a toast by the API client; also put
                // it under the field it belongs to. (No second toast here: it showed twice.)
                onFieldError(resp.data.field, resp.message);
            }
            setIsSubmitting(false);
        },
        [dispatch, invoiceId, buildPayload, autoAddToCatalog, id, role, documentType]
    );

    useEffect(() => {
        let isMounted = true;

        const loadInitialData = async () => {
            setIsInitialLoading(true);
            await Promise.all([
                fetchCustomers(),
                fetchInvoice(),
                fetchFromQuotation(),
                fetchDuplicateSource(),
                fetchNextInvoiceNumber(),
                fetchBusinessState(),
                fetchSettings(),
            ]);
            if (isMounted) {
                setIsInitialLoading(false);
            }
        };

        loadInitialData();

        return () => {
            isMounted = false;
        };
    }, [
        fetchBusinessState,
        fetchCustomers,
        fetchFromQuotation,
        fetchDuplicateSource,
        fetchInvoice,
        fetchNextInvoiceNumber,
        fetchSettings,
    ]);

    return {
        customers,
        editInitialValues,
        nextInvoiceNumber,
        businessState,
        businessCity,
        isInitialLoading,
        isSubmitting,
        handleInvoice,
    };
};

export default useCreateInvoice;
