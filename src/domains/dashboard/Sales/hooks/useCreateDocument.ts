import { useCallback, useEffect, useRef, useState } from 'react';

import { useSearchParams } from 'react-router-dom';

import { useAppDispatch } from '@src/hooks/hooks';
import { useAppSelector } from '@src/hooks/store';
import { showToast } from '@src/slices/apiSlice';

import { createCatalogItem } from '../api/catalog';
import {
    createDocument,
    getAllCustomersForSelect,
    getDocumentById,
    getNextDocumentNumberApi,
    updateDocument,
} from '../api/documents';
import { getProfileCompanyApi, getSettingsApi } from '../api/settings';
import { CreateDocumentFormValues, CustomerOption, FreightValues } from '../types/createDocument';
import { GetDocumentByIdResponse } from '../types/documentDetails';
import { DOC_LABEL, DocumentType } from '../types/documents';
import { calcDiscount, calcSubtotal, calcTax, calcTotal } from '../utils/documentCalculations';
import { isInterStateSupply, supplierGstState } from '../utils/gstStateCodes';

// Saved freight → the form's freight row (amounts as strings); null when there is none.
const toFreightValues = (freight: GetDocumentByIdResponse['freight']): FreightValues | null =>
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
const reverseChargeFormFields = (data: GetDocumentByIdResponse) => {
    const isLegacy = !!data.reverseCharge && !data.reverseChargeCategory;
    return {
        isReverseCharge: !!data.reverseCharge,
        reverseChargeCategory: data.reverseChargeCategory || '',
        itemReverseCharge: (item: GetDocumentByIdResponse['items'][number]) =>
            isLegacy ? true : !!item.reverseCharge,
    };
};

const toBuyerValues = (data: GetDocumentByIdResponse): CreateDocumentFormValues['buyer'] => ({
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
});

// Edit / duplicate keep the document's currency, so they use the as-entered figures (not the
// INR-converted ones) and a foreign-currency document isn't converted a second time on save.
// Convert-to-invoice starts the new invoice in INR (same as Invoicing), so it takes the stored
// INR figures; as-entered USD prices would otherwise be read as rupees.
const toItemValues = (
    data: GetDocumentByIdResponse,
    itemReverseCharge: (item: GetDocumentByIdResponse['items'][number]) => boolean,
    asEntered: boolean
): CreateDocumentFormValues['items'] =>
    data.items.map(item => ({
        ...item,
        taxMode: (item.taxMode ?? 'Exclusive') as 'Exclusive' | 'Inclusive',
        unitPrice: asEntered ? (item.originalUnitPrice ?? item.unitPrice) : item.unitPrice,
        netAmount: asEntered ? (item.originalNetAmount ?? item.netAmount) : item.netAmount,
        reverseCharge: itemReverseCharge(item),
    }));

type SaveResponse =
    | Awaited<ReturnType<typeof createDocument>>
    | Awaited<ReturnType<typeof updateDocument>>;

const useCreateDocument = (
    documentType: DocumentType,
    documentId?: string,
    fromSourceId?: string,
    // Set only when converting a quotation: the server then marks that quotation Converted.
    fromQuotationId?: string
) => {
    const [searchParams] = useSearchParams();
    // "Duplicate" row action: prefill a NEW document from an existing one.
    const duplicateFromId = searchParams.get('duplicateFrom') ?? undefined;
    const { id, role } = useAppSelector(state => state.reducer.auth);
    const dispatch = useAppDispatch();
    const [customers, setCustomers] = useState<CustomerOption[]>([]);
    const [editInitialValues, setEditInitialValues] = useState<CreateDocumentFormValues | null>(
        null
    );
    const [convertInitialValues, setConvertInitialValues] =
        useState<Partial<CreateDocumentFormValues> | null>(null);
    const [nextDocumentNumber, setNextDocumentNumber] = useState<string>('');
    const [businessState, setBusinessState] = useState<string>('');
    const [isLoading, setIsLoading] = useState(false);
    // True until the first load of everything the form needs has finished (see the effect below).
    const [isInitialLoading, setIsInitialLoading] = useState(true);
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [autoAddToCatalog, setAutoAddToCatalog] = useState(false);
    const label = DOC_LABEL[documentType];

    // Supplier state for CGST+SGST vs IGST: the GSTIN's state code first, then the company's
    // registered state (same as Invoicing and the server's tax-head check).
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

    const fetchNextDocumentNumber = useCallback(async () => {
        if (documentId) return;
        const data = await getNextDocumentNumberApi({
            userId: id,
            userType: role,
            documentType,
        });
        if (data && data.nextNumber) setNextDocumentNumber(String(data.nextNumber));
    }, [id, role, documentId, documentType]);

    const fetchCustomers = useCallback(async () => {
        const data = await getAllCustomersForSelect({ userId: id, userType: role });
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

    const fetchDocument = useCallback(async () => {
        if (!documentId) return;
        setIsLoading(true);
        const data = await getDocumentById({ userId: id, userType: role, documentId });
        if (!data) {
            dispatch(
                showToast({
                    description: `Failed to load ${label}.`,
                    variant: 'error',
                })
            );
        } else {
            const editRc = reverseChargeFormFields(data);
            setEditInitialValues({
                buyer: toBuyerValues(data),
                document: {
                    type: data.invoiceType as 'DOMESTIC' | 'INTERNATIONAL',
                    documentPrefix: data.prefix || '',
                    documentNumber: data.invoiceNumber,
                    currency: data.currency,
                    exchangeRate: data.conversionRate ? String(data.conversionRate) : '',
                    documentDate: data.invoiceDate,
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
                items: toItemValues(data, editRc.itemReverseCharge, true),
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
        setIsLoading(false);
    }, [documentId, label, id, role, dispatch]);

    // Convert (quotation / sales order → invoice) and Duplicate both prefill a NEW document;
    // its number and dates come fresh from settings (merged in the page).
    const fetchSourceDocument = useCallback(async () => {
        const sourceId = fromSourceId ?? duplicateFromId;
        if (!sourceId || documentId) return;
        const isDuplicate = !fromSourceId;
        setIsLoading(true);
        const data = await getDocumentById({ userId: id, userType: role, documentId: sourceId });
        if (!data) {
            if (isDuplicate) {
                dispatch(
                    showToast({
                        description: `Failed to load ${label.toLowerCase()} to duplicate.`,
                        variant: 'error',
                    })
                );
            }
        } else {
            const rc = reverseChargeFormFields(data);
            setConvertInitialValues({
                buyer: toBuyerValues(data),
                // Only a duplicate copies currency / cash sale / reverse charge; a conversion keeps
                // the new invoice's own defaults apart from the buyer, items and freight.
                ...(isDuplicate && {
                    document: {
                        type: data.invoiceType as 'DOMESTIC' | 'INTERNATIONAL',
                        currency: data.currency,
                        exchangeRate: data.conversionRate ? String(data.conversionRate) : '',
                        isCashSale: !!data.cashSale,
                        isReverseCharge: rc.isReverseCharge,
                        reverseChargeCategory: rc.reverseChargeCategory,
                    } as CreateDocumentFormValues['document'],
                }),
                items: toItemValues(data, rc.itemReverseCharge, isDuplicate),
                freight: toFreightValues(data.freight),
                additional: {
                    termsAndConditions: data.termsAndConditions,
                    notes: data.notes,
                    shippingCost: data.shippingCost,
                    isShippingTaxable: !!data.shippingTaxable,
                    // Nothing is marked as paid on a copy.
                    amountPaid: isDuplicate ? '' : (data.amountPaid ?? ''),
                    paymentMode: data.paymentMode,
                    signature: null,
                    removeSignature: false,
                },
            });
        }
        setIsLoading(false);
    }, [fromSourceId, duplicateFromId, documentId, id, role, dispatch, label]);

    const buildPayload = useCallback(
        (values: CreateDocumentFormValues, autoUpdateDocumentNumber: boolean) => {
            const {
                type: transactionType,
                documentPrefix: prefix,
                documentDate: invoiceDate,
                documentNumber: invoiceNumber,
                exchangeRate,
                ...documentRest
            } = values.document;
            const isInvoice = documentType === 'INVOICE';
            // Rule 46(n): only domestic invoices carry a Place of Supply (not quotations/orders).
            const placeOfSupply =
                transactionType === 'DOMESTIC' && isInvoice
                    ? documentRest.placeOfSupply || null
                    : null;
            const isInterState =
                transactionType === 'DOMESTIC' &&
                isInterStateSupply(businessState, placeOfSupply, values.buyer.state);
            let taxType: 'Intra-State' | 'Inter-State' | null = null;
            if (transactionType !== 'INTERNATIONAL') {
                taxType = isInterState ? 'Inter-State' : 'Intra-State';
            }
            // signature/removeSignature are only used to silently sync business Settings after a
            // successful create — they are not part of the document creation payload itself.
            // eslint-disable-next-line @typescript-eslint/no-unused-vars
            const { signature, removeSignature, ...additionalRest } = values.additional;
            const isShippingTaxable =
                transactionType === 'DOMESTIC' && !!additionalRest.isShippingTaxable;
            // Reverse charge: invoices only; RCM lines' GST isn't charged.
            const isReverseCharge =
                transactionType === 'DOMESTIC' && isInvoice && !!documentRest.isReverseCharge;
            const freight =
                transactionType === 'DOMESTIC' && values.freight
                    ? {
                          description: values.freight.description.trim(),
                          sac: values.freight.sac,
                          amount: Number(values.freight.amount) || 0,
                          taxRate: Number(values.freight.taxRate) || 0,
                          reverseCharge: isReverseCharge && !!values.freight.reverseCharge,
                      }
                    : null;
            const shippingCost = values.additional.shippingCost || '0';
            const shippingOptions = {
                taxable: isShippingTaxable,
                freight: values.freight ?? null,
                reverseCharge: isReverseCharge,
            };
            return {
                userId: id,
                userType: role,
                documentType,
                ...values.buyer,
                invoiceType: transactionType,
                prefix,
                invoiceDate,
                invoiceNumber: String(invoiceNumber),
                ...documentRest,
                conversionRate: exchangeRate ? parseFloat(exchangeRate) : undefined,
                ...(fromQuotationId && isInvoice && { fromQuotationId }),
                dateOfSupply: documentRest.dateOfSupply || null,
                placeOfSupply,
                isReverseCharge,
                reverseChargeCategory: isReverseCharge
                    ? documentRest.reverseChargeCategory || null
                    : null,
                freight,
                items: values.items.map(item => ({
                    ...item,
                    reverseCharge: isReverseCharge && !!item.reverseCharge,
                    discount: item.discount || '0',
                })),
                ...additionalRest,
                isShippingTaxable,
                shippingCost,
                amountPaid: values.additional.amountPaid || '0',
                subtotal: calcSubtotal(values.items),
                discount: calcDiscount(values.items),
                tax: calcTax(values.items, shippingCost, shippingOptions),
                totalAmount: calcTotal(values.items, shippingCost, shippingOptions),
                taxType,
                autoUpdateDocumentNumber: Boolean(autoUpdateDocumentNumber),
            };
        },
        [id, role, documentType, businessState, fromQuotationId]
    );

    // One key per visit to the create page, sent with every save attempt: if a save went through
    // but its reply was lost (timeout), saving again returns that document instead of a duplicate.
    const clientRequestIdRef = useRef<string>(crypto.randomUUID());

    const handleDocument = useCallback(
        async (
            values: CreateDocumentFormValues,
            autoUpdateDocumentNumber: boolean,
            onSuccess?: (id: string) => void,
            onFieldError?: (field: string, message: string) => void
        ) => {
            setIsSubmitting(true);
            const payload = buildPayload(values, autoUpdateDocumentNumber);
            const resp: SaveResponse = documentId
                ? await updateDocument({ ...payload, documentId })
                : await createDocument({ ...payload, clientRequestId: clientRequestIdRef.current });

            if (resp === false) {
                // Create: false only means no answer (timeout / network); the save may still
                // have gone through, and saving again is safe thanks to the key above.
                // (Update returns false for any error, whose message the API client already
                // showed, so nothing more to say there.)
                if (!documentId) {
                    dispatch(
                        showToast({
                            description: `We couldn't confirm the ${label.toLowerCase()} was saved. Saving again is safe: it won't create a duplicate.`,
                            variant: 'warning',
                        })
                    );
                }
            } else if ('fieldError' in resp) {
                // Server rejected a specific buyer field (e.g. duplicate phone/email when saving
                // the customer): show it under that input. The toast is already shown globally.
                const { field, message } = resp.fieldError;
                onFieldError?.(`buyer.${field}`, message);
            } else if (resp.status && (resp.data as { alreadySaved?: boolean })?.alreadySaved) {
                // A retry of a save that had already gone through: open the saved document.
                dispatch(
                    showToast({
                        description: `This ${label.toLowerCase()} was already saved.`,
                        variant: 'success',
                    })
                );
                onSuccess?.(resp.data?.id ?? '');
            } else if (resp.status) {
                dispatch(
                    showToast({
                        description: documentId
                            ? `${label} updated successfully`
                            : `${label} created successfully`,
                        variant: 'success',
                    })
                );
                // Auto-add manually entered items to catalog (only on create, not edit)
                if (!documentId && autoAddToCatalog) {
                    values.items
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
                onSuccess?.(resp.data?.id ?? documentId ?? '');
            } else if (resp.data?.field && onFieldError) {
                // The server's message is already shown as a toast by the API client; also put
                // it under the field it belongs to.
                onFieldError(resp.data.field, resp.message);
            }
            setIsSubmitting(false);
        },
        [dispatch, documentId, label, buildPayload, autoAddToCatalog, id, role]
    );

    // Same as Invoicing: load everything the form needs together and keep the page on its
    // skeleton until all of it is back, so the form isn't reset (losing typed input) when a late
    // answer such as the next document number arrives. A failed load still ends the wait.
    useEffect(() => {
        let isMounted = true;
        const loadInitialData = async () => {
            setIsInitialLoading(true);
            await Promise.all([
                fetchBusinessState(),
                fetchSettings(),
                fetchCustomers(),
                fetchDocument(),
                fetchSourceDocument(),
                fetchNextDocumentNumber(),
            ]);
            if (isMounted) setIsInitialLoading(false);
        };
        loadInitialData();
        return () => {
            isMounted = false;
        };
    }, [
        fetchBusinessState,
        fetchSettings,
        fetchCustomers,
        fetchDocument,
        fetchSourceDocument,
        fetchNextDocumentNumber,
    ]);

    return {
        customers,
        editInitialValues,
        convertInitialValues,
        nextDocumentNumber,
        businessState,
        isLoading,
        isInitialLoading,
        isSubmitting,
        handleDocument,
    };
};

export default useCreateDocument;
