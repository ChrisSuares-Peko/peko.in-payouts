import { useCallback, useEffect, useMemo, useState } from 'react';

import dayjs from 'dayjs';
import { useNavigate, useSearchParams } from 'react-router-dom';

import { useAppSelector } from '@src/hooks/store';
import { paths } from '@src/routes/paths';

import { getAllInvoices, getInvoiceById, getNextCreditNoteNumberApi } from '../../../api/invoices';
import { MAX_QUANTITY_DECIMALS } from '../../../constants/createInvoice';
import { fillCreditNoteText } from '../../../constants/settings';
import { CreateInvoiceFormValues, FreightValues, ItemValues } from '../../../types/createInvoice';
import { GetInvoiceByIdResponse } from '../../../types/invoice';
import { DocumentTextValues } from '../../../types/settings';
import { CreditNoteAvailableProduct } from '../../../utils/table_column/itemsTableColumns';

// creditNoteText: the Credit Note terms & notes from settings.
const useCreateCreditNote = (defaultDueDays = 15, creditNoteText?: DocumentTextValues) => {
    const { id: userId, role } = useAppSelector(state => state.reducer.auth);
    const navigate = useNavigate();
    const [searchParams] = useSearchParams();

    const cnInvoiceIdParam = searchParams.get('invoiceId');
    // Credit notes are shared by both modules: SalesX opens this page with service=SALES so its
    // own invoice can be read. Anything else keeps Invoicing's default.
    const cnInvoiceService = searchParams.get('service') === 'SALES' ? 'SALES' : undefined;

    const [cnLinkedInvoice, setCnLinkedInvoice] = useState<GetInvoiceByIdResponse | null>(null);
    const [loadingCnInvoice, setLoadingCnInvoice] = useState(false);
    const [invoiceOptions, setInvoiceOptions] = useState<{ id: string; label: string }[]>([]);
    const [loadingInvoices, setLoadingInvoices] = useState(false);
    const [nextCnNumber, setNextCnNumber] = useState('');

    useEffect(() => {
        setLoadingInvoices(true);
        getAllInvoices({ userId, userType: role, itemsPerPage: 100 }).then(data => {
            if (data) {
                setInvoiceOptions(
                    data.invoiceData.map(inv => ({
                        id: inv.id,
                        label: `${inv.prefix ?? ''}${inv.invoiceNumber} — ${inv.name}`,
                    }))
                );
            }
            setLoadingInvoices(false);
        });
    }, [userId, role]);

    const loadLinkedInvoice = useCallback(
        async (invoiceId: string) => {
            setLoadingCnInvoice(true);
            const [data, nextNum] = await Promise.all([
                getInvoiceById({ userId, userType: role, invoiceId, service: cnInvoiceService }),
                getNextCreditNoteNumberApi({ userId, userType: role }),
            ]);
            if (data) setCnLinkedInvoice(data);
            if (nextNum) setNextCnNumber(String(nextNum.nextNumber));
            setLoadingCnInvoice(false);
        },
        [userId, role, cnInvoiceService]
    );

    useEffect(() => {
        if (cnInvoiceIdParam) loadLinkedInvoice(cnInvoiceIdParam);
    }, [cnInvoiceIdParam, loadLinkedInvoice]);

    const handleInvoicePick = (invoiceId: string) => {
        navigate(
            `/${paths.invoice.index}/${paths.invoice.creditNoteCreate}?invoiceId=${invoiceId}`
        );
    };

    // How much of each line item is still creditable: original quantity minus whatever's
    // already been credited by prior credit notes issued against this same invoice.
    const [existingCreditNotes, setExistingCreditNotes] = useState<
        {
            items?: ItemValues[];
            shippingCost?: string;
            freight?: { amount?: number | string } | string | null;
        }[]
    >([]);

    useEffect(() => {
        if (!cnLinkedInvoice?.id) {
            setExistingCreditNotes([]);
            return;
        }
        getAllInvoices({
            userId,
            userType: role,
            documentType: 'CREDIT_NOTE',
            linkedInvoiceId: cnLinkedInvoice.id,
            itemsPerPage: 100,
        }).then(data => {
            if (data) setExistingCreditNotes(data.invoiceData as any);
        });
    }, [cnLinkedInvoice?.id, userId, role]);

    const availableProducts = useMemo<CreditNoteAvailableProduct[]>(() => {
        if (!cnLinkedInvoice) return [];

        const creditedQtyByItemId: Record<string, number> = {};
        existingCreditNotes.forEach(cn => {
            (cn.items || []).forEach(item => {
                if (!item.itemId) return;
                creditedQtyByItemId[item.itemId] =
                    (creditedQtyByItemId[item.itemId] || 0) + (parseFloat(item.quantity) || 0);
            });
        });

        return (cnLinkedInvoice.items || [])
            .filter(item => !!item.itemId)
            .map(item => {
                const originalQuantity = parseFloat(item.quantity) || 0;
                const alreadyCredited = creditedQtyByItemId[item.itemId as string] || 0;
                return {
                    itemId: item.itemId as string,
                    name: item.name,
                    hsn: item.hsn,
                    unit: item.unit,
                    // For a foreign-currency invoice, item.unitPrice is the INR-equivalent
                    // (recomputed server-side) — the credit note must match the as-entered
                    // figure, both for display and so the backend's price-match validation
                    // (which also compares against the original) agrees.
                    unitPrice: item.originalUnitPrice ?? item.unitPrice,
                    discount: item.discount,
                    taxRate: item.taxRate,
                    // Same tax treatment as the invoice line, so the credited value and tax match it.
                    taxMode: (item.taxMode === 'Inclusive' ? 'Inclusive' : 'Exclusive') as
                        | 'Inclusive'
                        | 'Exclusive',
                    productId: item.productId,
                    // Credited the way it was billed (GST paid by the recipient or not).
                    reverseCharge: !!item.reverseCharge,
                    // Rounded so float error (0.3 − 0.1 = 0.19999…) can't prefill a value that
                    // fails the decimals check or sits just under what the backend allows.
                    availableQuantity: Math.max(
                        0,
                        Number((originalQuantity - alreadyCredited).toFixed(MAX_QUANTITY_DECIMALS))
                    ),
                };
            })
            .filter(p => p.availableQuantity > 0);
    }, [cnLinkedInvoice, existingCreditNotes]);

    // The invoice's freight with what is still creditable (billed minus earlier credit notes);
    // null when the invoice has no freight or all of it has been credited.
    const creditNoteFreight = useMemo<FreightValues | null>(() => {
        const billed = cnLinkedInvoice?.freight;
        if (!billed) return null;
        const freightAmount = (freight: (typeof existingCreditNotes)[number]['freight']) => {
            if (typeof freight !== 'string') return Number(freight?.amount) || 0;
            try {
                return Number(JSON.parse(freight)?.amount) || 0;
            } catch {
                return 0;
            }
        };
        const creditedPaise = existingCreditNotes.reduce(
            (acc, cn) => acc + Math.round(freightAmount(cn.freight) * 100),
            0
        );
        const available = (Math.round((Number(billed.amount) || 0) * 100) - creditedPaise) / 100;
        if (available <= 0) return null;
        return {
            description: billed.description || '',
            sac: billed.sac || '',
            amount: String(available),
            taxRate: String(billed.taxRate ?? '0'),
            reverseCharge: !!billed.reverseCharge,
        };
    }, [cnLinkedInvoice, existingCreditNotes]);

    const cnInitialValues = useMemo<CreateInvoiceFormValues | null>(() => {
        if (!cnLinkedInvoice) return null;
        // For "Issued against Invoice No. [number] dated [date]" in the Credit Note terms.
        const linkedInvoiceNo = `${cnLinkedInvoice.prefix ?? ''}${cnLinkedInvoice.invoiceNumber}`;
        const linkedInvoiceDate = cnLinkedInvoice.invoiceDate
            ? dayjs(cnLinkedInvoice.invoiceDate).format('DD MMM YYYY')
            : '';
        // Per-line reverse charge (with a category) carries over; older invoices' flag doesn't.
        const isReverseCharge =
            !!cnLinkedInvoice.reverseCharge && !!cnLinkedInvoice.reverseChargeCategory;
        const items: ItemValues[] =
            availableProducts.length > 0
                ? availableProducts.map(p => ({
                      name: p.name,
                      hsn: p.hsn,
                      quantity: String(p.availableQuantity),
                      unit: p.unit,
                      unitPrice: p.unitPrice,
                      discount: p.discount,
                      taxRate: p.taxRate,
                      taxMode: p.taxMode,
                      netAmount: '',
                      productId: p.productId,
                      itemId: p.itemId,
                      reverseCharge: !!p.reverseCharge,
                  }))
                : [];

        return {
            buyer: {
                name: cnLinkedInvoice.name || '',
                gstNumber: cnLinkedInvoice.gstNumber || '',
                address: cnLinkedInvoice.address || '',
                city: cnLinkedInvoice.city || '',
                state: cnLinkedInvoice.state || '',
                country: cnLinkedInvoice.country || '',
                pincode: cnLinkedInvoice.pincode || '',
                email: cnLinkedInvoice.email || '',
                phoneNumber: cnLinkedInvoice.phoneNumber || '',
                saveCustomer: false,
            },
            invoice: {
                // Currency, exchange rate, and type are all inherited from the linked invoice,
                // not independently settable on a credit note — same as Peko-AE.
                type: (cnLinkedInvoice.invoiceType as 'DOMESTIC' | 'INTERNATIONAL') || 'DOMESTIC',
                invoicePrefix: 'CN-',
                invoiceNumber: nextCnNumber,
                currency: cnLinkedInvoice.currency || 'INR',
                exchangeRate: cnLinkedInvoice.conversionRate
                    ? String(cnLinkedInvoice.conversionRate)
                    : '',
                invoiceDate: dayjs().format('YYYY-MM-DD'),
                dueDate: '',
                dateOfSupply: '',
                isCashSale: !!cnLinkedInvoice.cashSale,
                // Tax heads must match the linked invoice's.
                placeOfSupply: cnLinkedInvoice.placeOfSupply || '',
                isReverseCharge,
                reverseChargeCategory: isReverseCharge
                    ? cnLinkedInvoice.reverseChargeCategory || ''
                    : '',
            },
            items,
            // Remaining freight prefilled; the user can lower it or remove the row.
            freight: creditNoteFreight,
            additional: {
                // The Credit Note terms & notes from settings (not the invoice's payment terms),
                // with the linked invoice's number and date filled in.
                termsAndConditions: fillCreditNoteText(
                    creditNoteText?.termsAndConditions ?? '',
                    linkedInvoiceNo,
                    linkedInvoiceDate
                ),
                notes: fillCreditNoteText(
                    creditNoteText?.notes ?? '',
                    linkedInvoiceNo,
                    linkedInvoiceDate
                ),
                shippingCost: '',
                // Credited shipping is taxed the same way the invoice's was.
                isShippingTaxable: !!cnLinkedInvoice.shippingTaxable,
                amountPaid: '',
                paymentMode: cnLinkedInvoice.paymentMode || 'CASH',
                signature: null,
                removeSignature: false,
            },
            creditNote: {
                reason: '',
                reasonDetail: '',
            },
        };
    }, [cnLinkedInvoice, nextCnNumber, availableProducts, creditNoteFreight, creditNoteText]);

    const handleCreditNoteSubmit = (values: CreateInvoiceFormValues) => {
        navigate(`/${paths.invoice.index}/${paths.invoice.creditNotePreview}`, {
            state: {
                formValues: values,
                linkedInvoiceId: cnLinkedInvoice?.id,
                linkedInvoice: cnLinkedInvoice,
                reason: values.creditNote?.reason ?? '',
                reasonDetail: values.creditNote?.reasonDetail ?? '',
            },
        });
    };

    return {
        cnLinkedInvoice,
        loadingCnInvoice,
        invoiceOptions,
        loadingInvoices,
        cnInitialValues,
        availableProducts,
        creditNoteFreight,
        handleInvoicePick,
        handleCreditNoteSubmit,
    };
};

export default useCreateCreditNote;
