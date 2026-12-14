import { useEffect, useRef, useState } from 'react';

import { ArrowLeftOutlined, CheckCircleOutlined, PrinterOutlined } from '@ant-design/icons';
import { Button, Flex, Skeleton, Spin, Typography } from 'antd';
import { useLocation, useNavigate, useParams } from 'react-router-dom';

import { useAppDispatch } from '@src/hooks/hooks';
import { useAppSelector } from '@src/hooks/store';
import { paths } from '@src/routes/paths';
import { showToast } from '@src/slices/apiSlice';
import whitelabel from '@src/whitelabel';

import { createCreditNoteApi, getInvoiceById } from '../../api/invoices';
import CancelledBanner from '../../components/cancelledInvoices/CancelledBanner';
import useInvoiceDetails, { buildPdfFileName } from '../../hooks/invoiceDetails/useInvoiceDetails';
import useSettings from '../../hooks/useSettings';
import { CreateInvoiceFormValues, ItemValues } from '../../types/createInvoice';
import { GetInvoiceByIdResponse } from '../../types/invoice';
import { isInterStateSupply, supplierGstState } from '../../utils/gstStateCodes';
import { formatAmount } from '../../utils/helperFunctions';
import {
    calcDiscount,
    calcReverseChargeTax,
    calcShippingBreakup,
    calcSubtotal,
    calcTax,
    calcTaxableValue,
    calcTotal,
    computeLineAmounts,
    formatShippingTaxNote,
    freightAsItem,
    ShippingTaxOptions,
} from '../../utils/invoiceCalculations';

// en-IN grouped rupee amount ("₹ 45,999.99"); tolerates the string/blank values the form holds.
const inr = (value?: number | string | null) => formatAmount(Number(value) || 0);

interface PreviewState {
    formValues: CreateInvoiceFormValues;
    linkedInvoiceId: string;
    linkedInvoice: GetInvoiceByIdResponse;
    reason: string;
    reasonDetail: string;
}

const REASON_LABELS: Record<string, string> = {
    GOODS_RETURNED: 'Goods Returned',
    OVERCHARGE: 'Overcharge',
    SERVICE_CANCELLED: 'Service Cancelled',
    DISCOUNT: 'Discount',
    OTHER: 'Other',
};

// Credited shipping is taxed across the linked invoice's lines at their rates (mirrors the
// backend). Falls back to the credit note's own lines if the invoice's aren't loaded yet.
const getCreditNoteShippingOptions = (
    formValues: CreateInvoiceFormValues,
    linkedInvoice?: GetInvoiceByIdResponse | null
): ShippingTaxOptions => ({
    taxable: !!formValues.additional.isShippingTaxable,
    basisItems: linkedInvoice?.items?.length ? linkedInvoice.items : undefined,
    // Credited freight and reverse charge follow the invoice (the server re-applies both).
    freight: formValues.freight ?? null,
    reverseCharge: !!formValues.invoice.isReverseCharge,
});

// Client-side credit note template (rendered before issuing)
const CreditNoteTemplate = ({
    formValues,
    linkedInvoice,
    reason,
    reasonDetail,
    sellerName,
    sellerPhone,
    sellerEmail,
    sellerState,
    sellerAddress = '',
    sellerGstin = '',
    logoUrl,
    signatureUrl,
}: {
    formValues: CreateInvoiceFormValues;
    linkedInvoice: GetInvoiceByIdResponse;
    reason: string;
    reasonDetail: string;
    sellerName: string;
    sellerPhone: string;
    sellerEmail: string;
    sellerState: string;
    // Rule 53(1A)(a): supplier address and GSTIN.
    sellerAddress?: string;
    sellerGstin?: string;
    logoUrl?: string | null;
    // Rule 53(1A)(i): the supplier's signature, same block as the downloaded PDF.
    signatureUrl?: string | null;
}) => {
    const items: ItemValues[] = formValues.items || [];
    const subtotal = parseFloat(calcSubtotal(items) as string) || 0;
    const discount = parseFloat(calcDiscount(items) as string) || 0;
    // Credited shipping is taxed like the invoice's: split across the invoice's own lines.
    const { shippingCost } = formValues.additional;
    const shippingOptions = getCreditNoteShippingOptions(formValues, linkedInvoice);
    const taxableValue =
        parseFloat(calcTaxableValue(items, shippingCost, shippingOptions) as string) || 0;
    const tax = parseFloat(calcTax(items, shippingCost, shippingOptions) as string) || 0;
    const total = parseFloat(calcTotal(items, shippingCost, shippingOptions) as string) || 0;
    // GST on reverse-charge lines: shown, never part of the credit total.
    const reverseChargeTax =
        parseFloat(calcReverseChargeTax(items, shippingCost, shippingOptions) as string) || 0;
    const isReverseCharge = !!formValues.invoice.isReverseCharge;
    const { freight } = formValues;
    const freightLine = freight ? computeLineAmounts(freightAsItem(freight)) : null;
    const isRcmFreight = isReverseCharge && !!freight?.reverseCharge;
    const shippingTaxNote = formatShippingTaxNote(
        calcShippingBreakup(items, shippingCost, shippingOptions),
        shippingCost
    );
    const shippingRow = shippingCost && parseFloat(shippingCost) > 0 && (
        <div
            style={{
                display: 'flex',
                justifyContent: 'space-between',
                padding: '4px 0',
                fontSize: 13,
            }}
        >
            <span style={{ color: '#6b7280' }}>Shipping</span>
            <span>{inr(shippingCost)}</span>
        </div>
    );

    // Place of Supply is the linked invoice's, so the tax heads match it.
    const isInterState = isInterStateSupply(
        sellerState,
        formValues.invoice.placeOfSupply,
        formValues.buyer.state
    );

    const taxLabel = isInterState ? 'IGST' : 'CGST + SGST';
    const cnNumber = `${formValues.invoice.invoicePrefix || 'CN-'}${formValues.invoice.invoiceNumber || ''}`;
    const linkedRef = `${linkedInvoice?.prefix ?? ''}${linkedInvoice?.invoiceNumber ?? ''}`;
    // Rule 53(1A)(e): the recipient's full address, not just the first line.
    const recipientAddress = [
        formValues.buyer.address,
        formValues.buyer.city,
        formValues.buyer.state,
        formValues.buyer.pincode,
    ]
        .filter(Boolean)
        .join(', ');

    return (
        <div
            className="px-4 pt-5 pb-4 sm:px-8 sm:pt-8 sm:pb-6"
            style={{
                background: '#fff',
                borderRadius: 8,
                border: '1px solid #e5e7eb',
                fontFamily: 'Arial, sans-serif',
                fontSize: 13,
                color: '#111',
                width: '100%',
                boxSizing: 'border-box',
            }}
        >
            {/* Header */}
            <div
                className="flex flex-col sm:flex-row sm:justify-between sm:items-start gap-3"
                style={{
                    marginBottom: 16,
                }}
            >
                <div>
                    {logoUrl && (
                        <img src={logoUrl} alt="logo" style={{ maxHeight: 48, marginBottom: 8 }} />
                    )}
                    <div style={{ fontSize: 22, fontWeight: 700 }}>Credit Note</div>
                    <div style={{ marginTop: 6, display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                        {linkedRef && (
                            <span
                                style={{
                                    background: '#fef3c7',
                                    color: '#92400e',
                                    borderRadius: 4,
                                    padding: '2px 8px',
                                    fontSize: 11,
                                }}
                            >
                                Reference: {linkedRef}
                            </span>
                        )}
                        <span
                            style={{
                                background: '#ecfdf5',
                                color: '#065f46',
                                borderRadius: 4,
                                padding: '2px 8px',
                                fontSize: 11,
                            }}
                        >
                            {REASON_LABELS[reason] ?? reason}
                        </span>
                    </div>
                    {reasonDetail && (
                        <div style={{ marginTop: 4, fontSize: 11, color: '#6b7280' }}>
                            {reasonDetail}
                        </div>
                    )}
                </div>
                <div className="text-left sm:text-right" style={{ fontSize: 12, lineHeight: 1.8 }}>
                    <div style={{ fontWeight: 700, fontSize: 15 }}>{cnNumber}</div>
                    {formValues.invoice.invoiceDate && (
                        <div style={{ color: '#6b7280' }}>
                            Issue Date: {formValues.invoice.invoiceDate}
                        </div>
                    )}
                </div>
            </div>

            <div style={{ borderTop: '1px solid #e5e7eb', margin: '12px 0' }} />

            {/* FROM / BILLED TO */}
            <div className="flex flex-col sm:flex-row gap-4 sm:gap-8" style={{ marginBottom: 20 }}>
                <div className="sm:flex-1">
                    <div
                        style={{
                            fontSize: 10,
                            color: '#9ca3af',
                            fontWeight: 600,
                            marginBottom: 4,
                            letterSpacing: 1,
                        }}
                    >
                        SUPPLIER
                    </div>
                    <div style={{ fontWeight: 700 }}>{sellerName}</div>
                    {sellerAddress && <div style={{ color: '#374151' }}>{sellerAddress}</div>}
                    {sellerGstin && (
                        <div style={{ color: '#374151', fontSize: 11 }}>GSTIN: {sellerGstin}</div>
                    )}
                    {sellerState && (
                        <div style={{ color: '#374151', fontSize: 11 }}>State: {sellerState}</div>
                    )}
                    {sellerPhone && <div style={{ color: '#374151' }}>{sellerPhone}</div>}
                    {sellerEmail && <div style={{ color: '#374151' }}>{sellerEmail}</div>}
                </div>
                <div className="sm:flex-1">
                    <div
                        style={{
                            fontSize: 10,
                            color: '#9ca3af',
                            fontWeight: 600,
                            marginBottom: 4,
                            letterSpacing: 1,
                        }}
                    >
                        RECIPIENT
                    </div>
                    <div style={{ fontWeight: 700 }}>{formValues.buyer.name}</div>
                    {recipientAddress && <div style={{ color: '#374151' }}>{recipientAddress}</div>}
                    {formValues.buyer.phoneNumber && (
                        <div style={{ color: '#374151' }}>{formValues.buyer.phoneNumber}</div>
                    )}
                    {formValues.buyer.email && (
                        <div style={{ color: '#374151' }}>{formValues.buyer.email}</div>
                    )}
                    {formValues.buyer.gstNumber && (
                        <div style={{ color: '#374151', fontSize: 11 }}>
                            GSTIN: {formValues.buyer.gstNumber}
                        </div>
                    )}
                    {formValues.buyer.state && (
                        <div style={{ color: '#374151', fontSize: 11 }}>
                            State: {formValues.buyer.state}
                        </div>
                    )}
                </div>
                <div className="text-left sm:text-right" style={{ fontSize: 12 }}>
                    <div
                        style={{
                            fontSize: 10,
                            color: '#9ca3af',
                            fontWeight: 600,
                            letterSpacing: 1,
                            marginBottom: 4,
                        }}
                    >
                        ORIGINAL INVOICE
                    </div>
                    {linkedRef && (
                        <div>
                            <span style={{ color: '#6b7280' }}>Invoice No. </span>
                            <strong>{linkedRef}</strong>
                        </div>
                    )}
                    {linkedInvoice?.invoiceDate && (
                        <div>
                            <span style={{ color: '#6b7280' }}>Invoice Date </span>
                            <strong>{linkedInvoice.invoiceDate}</strong>
                        </div>
                    )}
                    {formValues.invoice.placeOfSupply && (
                        <div>
                            <span style={{ color: '#6b7280' }}>Place of Supply </span>
                            <strong>{formValues.invoice.placeOfSupply}</strong>
                        </div>
                    )}
                </div>
            </div>

            {/* Items Table */}
            <div className="overflow-x-auto mb-4">
                <table style={{ width: '100%', minWidth: 560, borderCollapse: 'collapse' }}>
                    <thead>
                        <tr style={{ background: '#1f2937', color: '#fff' }}>
                            {[
                                'Description',
                                'HSN',
                                'Qty',
                                'Price',
                                'Disc %',
                                'GST %',
                                'Amount',
                            ].map(h => (
                                <th
                                    key={h}
                                    style={{
                                        padding: '8px 10px',
                                        textAlign: h === 'Description' ? 'left' : 'right',
                                        fontWeight: 600,
                                        fontSize: 12,
                                    }}
                                >
                                    {h}
                                </th>
                            ))}
                        </tr>
                    </thead>
                    <tbody>
                        {items.map((item, idx) => (
                            <tr key={idx} style={{ borderBottom: '1px solid #e5e7eb' }}>
                                <td style={{ padding: '8px 10px' }}>{item.name}</td>
                                <td
                                    style={{
                                        padding: '8px 10px',
                                        textAlign: 'right',
                                        color: '#6b7280',
                                    }}
                                >
                                    {item.hsn || '—'}
                                </td>
                                <td style={{ padding: '8px 10px', textAlign: 'right' }}>
                                    {item.quantity} {item.unit}
                                </td>
                                <td style={{ padding: '8px 10px', textAlign: 'right' }}>
                                    {inr(item.unitPrice)}
                                </td>
                                <td style={{ padding: '8px 10px', textAlign: 'right' }}>
                                    {item.discount || 0}%
                                </td>
                                <td style={{ padding: '8px 10px', textAlign: 'right' }}>
                                    {/* The item's full GST rate, never half (Rule 53(1A)(h)). */}
                                    {`${parseFloat(item.taxRate || '0') || 0}%`}
                                    {isReverseCharge && item.reverseCharge ? ' (RCM)' : ''}
                                </td>
                                <td style={{ padding: '8px 10px', textAlign: 'right' }}>
                                    {inr(item.netAmount)}
                                </td>
                            </tr>
                        ))}
                        {freight && freightLine && (
                            <tr className="border-b border-borderGray">
                                <td style={{ padding: '8px 10px' }}>{freight.description}</td>
                                <td style={{ padding: '8px 10px', textAlign: 'right' }}>
                                    <Typography.Text type="secondary">
                                        {freight.sac || '—'}
                                    </Typography.Text>
                                </td>
                                <td style={{ padding: '8px 10px', textAlign: 'right' }}>1 OTH</td>
                                <td style={{ padding: '8px 10px', textAlign: 'right' }}>
                                    {inr(freight.amount)}
                                </td>
                                <td style={{ padding: '8px 10px', textAlign: 'right' }}>0%</td>
                                <td style={{ padding: '8px 10px', textAlign: 'right' }}>
                                    {`${parseFloat(freight.taxRate || '0') || 0}%`}
                                    {isRcmFreight ? ' (RCM)' : ''}
                                </td>
                                <td style={{ padding: '8px 10px', textAlign: 'right' }}>
                                    {inr(isRcmFreight ? freightLine.taxable : freightLine.total)}
                                </td>
                            </tr>
                        )}
                    </tbody>
                </table>
            </div>

            {/* Totals */}
            <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
                <div style={{ width: 280 }}>
                    <div
                        style={{
                            display: 'flex',
                            justifyContent: 'space-between',
                            padding: '4px 0',
                            fontSize: 13,
                        }}
                    >
                        <span style={{ color: '#6b7280' }}>Subtotal</span>
                        <span>{inr(subtotal)}</span>
                    </div>
                    {discount > 0 && (
                        <div
                            style={{
                                display: 'flex',
                                justifyContent: 'space-between',
                                padding: '4px 0',
                                fontSize: 13,
                            }}
                        >
                            <span style={{ color: '#6b7280' }}>Discount</span>
                            <span>-{inr(discount)}</span>
                        </div>
                    )}
                    {freight && (
                        <Flex justify="space-between" className="py-1 text-[13px]">
                            <Typography.Text type="secondary">Freight</Typography.Text>
                            <span>{inr(freight.amount)}</span>
                        </Flex>
                    )}
                    {shippingTaxNote && (
                        <>
                            {shippingRow}
                            <Typography.Text type="secondary" style={{ fontSize: 11 }}>
                                {shippingTaxNote}
                            </Typography.Text>
                        </>
                    )}
                    <div
                        style={{
                            display: 'flex',
                            justifyContent: 'space-between',
                            padding: '4px 0',
                            fontSize: 13,
                        }}
                    >
                        <span style={{ color: '#6b7280' }}>Taxable Value</span>
                        <span>{inr(taxableValue)}</span>
                    </div>
                    <div
                        style={{
                            display: 'flex',
                            justifyContent: 'space-between',
                            padding: '4px 0',
                            fontSize: 13,
                        }}
                    >
                        <span style={{ color: '#6b7280' }}>{taxLabel}</span>
                        <span>{inr(tax)}</span>
                    </div>
                    {reverseChargeTax > 0 && (
                        <Flex vertical className="py-1 text-[13px]">
                            <Flex justify="space-between">
                                <Typography.Text type="secondary">
                                    {taxLabel} payable by recipient (RCM)
                                </Typography.Text>
                                <span>{inr(reverseChargeTax)}</span>
                            </Flex>
                            <Typography.Text type="secondary" style={{ fontSize: 11 }}>
                                Paid by the recipient under reverse charge. Not in the credit total.
                            </Typography.Text>
                        </Flex>
                    )}
                    {!shippingTaxNote && shippingRow}
                    <div
                        style={{
                            display: 'flex',
                            justifyContent: 'space-between',
                            padding: '8px 10px',
                            marginTop: 4,
                            background: 'var(--brand-surface-color)',
                            borderRadius: 6,
                        }}
                    >
                        <span style={{ color: 'var(--cta-color)', fontWeight: 700 }}>
                            Credit Total
                        </span>
                        <span style={{ color: 'var(--cta-color)', fontWeight: 700 }}>
                            {inr(total)}
                        </span>
                    </div>
                </div>
            </div>

            {/* Signature (Rule 53(1A)(i)) */}
            <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: 24 }}>
                <div style={{ textAlign: 'center', minWidth: 200 }}>
                    <div style={{ fontSize: 12, fontWeight: 600, marginBottom: 8 }}>
                        For {sellerName}
                    </div>
                    <div
                        style={{
                            height: 64,
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                        }}
                    >
                        {signatureUrl && (
                            <img
                                src={signatureUrl}
                                alt="Signature"
                                style={{ maxWidth: 160, maxHeight: 64, objectFit: 'contain' }}
                            />
                        )}
                    </div>
                    <div
                        style={{
                            fontSize: 11,
                            color: '#6b7280',
                            borderTop: '1px solid #e5e7eb',
                            paddingTop: 4,
                        }}
                    >
                        Authorised Signatory
                    </div>
                </div>
            </div>

            {/* Footer */}
            <div style={{ marginTop: 24, borderTop: '1px solid #e5e7eb', paddingTop: 12 }}>
                <div style={{ fontSize: 10, color: '#9ca3af', marginBottom: 8 }}>
                    This credit note is issued in accordance with applicable GST regulations.
                    Reference the original invoice number for your records.
                </div>
                <div
                    style={{ textAlign: 'right', fontSize: 11, color: '#374151', fontWeight: 600 }}
                >
                    Credit Note created using <strong>{whitelabel.name}</strong>
                </div>
            </div>
        </div>
    );
};

// --- Main Component ---
const CreditNotePreview = () => {
    const navigate = useNavigate();
    const location = useLocation();
    const { id: cnId } = useParams<{ id?: string }>();
    const { id: userId, role } = useAppSelector(state => state.reducer.auth);
    const dispatch = useAppDispatch();

    const previewState = location.state as PreviewState | null;
    const isViewMode = !!cnId;

    const [isIssuing, setIsIssuing] = useState(false);
    // One idempotency key per visit to this preview (see clientRequestId below).
    const clientRequestIdRef = useRef<string>(crypto.randomUUID());
    const [linkedInvoiceData, setLinkedInvoiceData] = useState<GetInvoiceByIdResponse | null>(null);

    const { settings } = useSettings({ autoFetch: true, skipProfile: false });

    const { invoiceData, isLoading, downloadCreditNotePdf, isDownloadingCreditNote } =
        useInvoiceDetails(isViewMode ? cnId : undefined);

    useEffect(() => {
        if (!invoiceData) return;
        const linkedId =
            (invoiceData as any).linkedInvoiceId ||
            (invoiceData as any).creditNoteDetails?.linkedInvoiceId;
        if (!linkedId) return;
        getInvoiceById({ userId, userType: role, invoiceId: String(linkedId) }).then(data => {
            if (data) setLinkedInvoiceData(data);
        });
    }, [invoiceData, userId, role]);

    const handleIssueCreditNote = async () => {
        if (!previewState) return;
        const { formValues, linkedInvoiceId, reason, reasonDetail } = previewState;
        setIsIssuing(true);

        const payload = {
            userId,
            userType: role,
            documentType: 'CREDIT_NOTE',
            linkedInvoiceId,
            reason,
            additionalDetails: reasonDetail || '',
            name: formValues.buyer.name,
            gstNumber: formValues.buyer.gstNumber,
            address: formValues.buyer.address,
            city: formValues.buyer.city,
            state: formValues.buyer.state,
            country: formValues.buyer.country,
            pincode: formValues.buyer.pincode,
            email: formValues.buyer.email,
            phoneNumber: formValues.buyer.phoneNumber,
            saveCustomer: false,
            // Same key on every attempt from this preview: a retried "Issue" after a lost reply
            // returns the credit note already issued instead of a second one.
            clientRequestId: clientRequestIdRef.current,
            invoiceType: 'DOMESTIC',
            prefix: formValues.invoice.invoicePrefix,
            invoiceNumber: formValues.invoice.invoiceNumber,
            invoiceDate: formValues.invoice.invoiceDate,
            // A credit note has no due date (Rule 53(1A)) — the server stores none either way.
            dueDate: '',
            currency: 'INR',
            items: formValues.items,
            // Credited freight — the server keeps the invoice's rate, SAC and RCM flag.
            freight: formValues.freight
                ? {
                      description: formValues.freight.description,
                      sac: formValues.freight.sac,
                      amount: Number(formValues.freight.amount) || 0,
                      taxRate: Number(formValues.freight.taxRate) || 0,
                      reverseCharge: !!formValues.freight.reverseCharge,
                  }
                : null,
            termsAndConditions: formValues.additional.termsAndConditions,
            notes: formValues.additional.notes,
            shippingCost: formValues.additional.shippingCost,
            amountPaid: formValues.additional.amountPaid,
            paymentMode: formValues.additional.paymentMode,
            subtotal: calcSubtotal(formValues.items),
            discount: calcDiscount(formValues.items),
            tax: calcTax(
                formValues.items,
                formValues.additional.shippingCost,
                getCreditNoteShippingOptions(formValues, previewState.linkedInvoice)
            ),
            totalAmount: calcTotal(
                formValues.items,
                formValues.additional.shippingCost,
                getCreditNoteShippingOptions(formValues, previewState.linkedInvoice)
            ),
        };

        const resp = await createCreditNoteApi(payload as any);
        setIsIssuing(false);

        if (resp && (resp as any).status) {
            dispatch(
                showToast({
                    description: (resp as any).data?.alreadySaved
                        ? 'This credit note was already issued.'
                        : 'Credit note issued successfully.',
                    variant: 'success',
                })
            );
            const createdId = (resp as any).data?.id;
            if (createdId) {
                navigate(
                    `/${paths.invoice.index}/${paths.invoice.creditNoteDetails.replace(':id', createdId)}`
                );
            } else {
                navigate(`/${paths.invoice.index}/${paths.invoice.creditNotes}`);
            }
        } else if (resp === false) {
            // No answer (timeout / network) or an error the API client has already shown.
            // Issuing again is safe: the same key returns a credit note that did go through.
            dispatch(
                showToast({
                    description:
                        "We couldn't confirm the credit note was issued. Issuing again is safe: it won't create a duplicate.",
                    variant: 'warning',
                })
            );
        }
    };

    // --- VIEW MODE ---
    if (isViewMode) {
        if (isLoading) return <Skeleton active />;

        const cnDetails = invoiceData?.creditNoteDetails;

        // Build formValues shape from loaded invoiceData for template reuse
        const viewFormValues: CreateInvoiceFormValues | null = invoiceData
            ? {
                  buyer: {
                      name: invoiceData.name,
                      gstNumber: invoiceData.gstNumber,
                      address: invoiceData.address,
                      city: invoiceData.city,
                      state: invoiceData.state,
                      country: invoiceData.country,
                      pincode: invoiceData.pincode,
                      email: invoiceData.email,
                      phoneNumber: invoiceData.phoneNumber,
                      saveCustomer: false,
                  },
                  invoice: {
                      type: invoiceData.invoiceType,
                      invoicePrefix: invoiceData.prefix,
                      invoiceNumber: invoiceData.invoiceNumber,
                      currency: invoiceData.currency,
                      exchangeRate: invoiceData.conversionRate
                          ? String(invoiceData.conversionRate)
                          : '',
                      invoiceDate: invoiceData.invoiceDate,
                      dueDate: invoiceData.dueDate,
                      dateOfSupply: invoiceData.dateOfSupply || '',
                      isCashSale: !!invoiceData.cashSale,
                      // Shown on the credit note (it's the linked invoice's).
                      placeOfSupply: invoiceData.placeOfSupply || '',
                      isReverseCharge:
                          !!invoiceData.reverseCharge && !!invoiceData.reverseChargeCategory,
                      reverseChargeCategory: invoiceData.reverseChargeCategory || '',
                  },
                  items: invoiceData.items.map(item => ({
                      name: item.name,
                      hsn: item.hsn,
                      quantity: item.quantity,
                      unit: item.unit,
                      unitPrice: item.unitPrice,
                      discount: item.discount,
                      taxRate: item.taxRate,
                      taxMode: (item.taxMode === 'Inclusive' ? 'Inclusive' : 'Exclusive') as
                          | 'Inclusive'
                          | 'Exclusive',
                      netAmount: item.netAmount,
                      reverseCharge: !!item.reverseCharge,
                  })),
                  freight: invoiceData.freight
                      ? {
                            description: invoiceData.freight.description || '',
                            sac: invoiceData.freight.sac || '',
                            amount: String(invoiceData.freight.amount ?? ''),
                            taxRate: String(invoiceData.freight.taxRate ?? '0'),
                            reverseCharge: !!invoiceData.freight.reverseCharge,
                        }
                      : null,
                  additional: {
                      termsAndConditions: invoiceData.termsAndConditions,
                      notes: invoiceData.notes,
                      shippingCost: invoiceData.shippingCost,
                      isShippingTaxable: !!invoiceData.shippingTaxable,
                      amountPaid: invoiceData.amountPaid,
                      paymentMode: invoiceData.paymentMode,
                      signature: null,
                      removeSignature: false,
                  },
              }
            : null;

        const viewLinkedInvoice = {
            prefix: cnDetails?.linkedInvoicePrefix || '',
            invoiceNumber: cnDetails?.linkedInvoiceNumber || '',
            invoiceDate: linkedInvoiceData?.invoiceDate || '',
            dueDate: linkedInvoiceData?.dueDate || '',
            items: linkedInvoiceData?.items ?? [],
        } as GetInvoiceByIdResponse;

        return (
            <Flex vertical className="w-full pt-3" gap={16}>
                <div style={{ maxWidth: 800, margin: '0 auto', width: '100%' }}>
                    <Flex
                        justify="space-between"
                        align="center"
                        gap={12}
                        className="flex-wrap sm:flex-nowrap mb-3"
                    >
                        <Typography.Title level={4} className="!mb-0 shrink-0">
                            Credit Note
                        </Typography.Title>
                        <Flex gap={8} align="center">
                            <Button
                                icon={<PrinterOutlined />}
                                loading={isDownloadingCreditNote}
                                onClick={() =>
                                    downloadCreditNotePdf(
                                        cnId,
                                        buildPdfFileName(
                                            `${invoiceData?.prefix ?? ''}${invoiceData?.invoiceNumber ?? ''}`,
                                            invoiceData?.name
                                        )
                                    )
                                }
                            >
                                Print / Download
                            </Button>
                            <Button
                                icon={<ArrowLeftOutlined />}
                                onClick={() =>
                                    navigate(`/${paths.invoice.index}/${paths.invoice.creditNotes}`)
                                }
                            >
                                Back
                            </Button>
                        </Flex>
                    </Flex>
                    {invoiceData?.status === 'CANCELLED' && (
                        <div className="mb-3">
                            <CancelledBanner
                                documentLabel="Credit note"
                                cancelReason={invoiceData.cancelReason}
                                cancelRemark={invoiceData.cancelRemark}
                                cancelledAt={invoiceData.cancelledAt ?? invoiceData.updatedAt}
                            />
                        </div>
                    )}
                    {viewFormValues ? (
                        <CreditNoteTemplate
                            formValues={viewFormValues}
                            linkedInvoice={viewLinkedInvoice}
                            reason={cnDetails?.reason || ''}
                            reasonDetail={cnDetails?.additionalDetails || ''}
                            sellerName={settings?.businessName || ''}
                            sellerPhone={settings?.phone || ''}
                            sellerEmail={settings?.email || ''}
                            sellerState={supplierGstState(settings?.gstNo, settings?.state)}
                            sellerAddress={[
                                settings?.address,
                                settings?.city,
                                settings?.state,
                                settings?.pincode,
                            ]
                                .filter(Boolean)
                                .join(', ')}
                            sellerGstin={settings?.gstNo || ''}
                            logoUrl={settings?.logoUrl}
                            signatureUrl={settings?.signatureUrl}
                        />
                    ) : (
                        <Flex
                            align="center"
                            justify="center"
                            className="w-full min-h-[400px] bg-[#F8FAFC] rounded-xl"
                        >
                            <Spin />
                        </Flex>
                    )}
                </div>
            </Flex>
        );
    }

    // --- PREVIEW MODE (before issuing) ---
    if (!previewState) {
        return (
            <Flex align="center" justify="center" className="h-64">
                <Flex vertical align="center" gap={12}>
                    <Typography.Text type="warning">No credit note data found.</Typography.Text>
                    <Button
                        onClick={() =>
                            navigate(`/${paths.invoice.index}/${paths.invoice.creditNotes}`)
                        }
                    >
                        Go Back
                    </Button>
                </Flex>
            </Flex>
        );
    }

    const { formValues, linkedInvoice, reason, reasonDetail } = previewState;

    return (
        <Flex vertical className="w-full pt-3" gap={16}>
            <div style={{ maxWidth: 800, margin: '0 auto', width: '100%' }}>
                <Flex
                    justify="space-between"
                    align="center"
                    gap={12}
                    className="flex-wrap sm:flex-nowrap mb-3"
                >
                    <Typography.Title level={4} className="!mb-0 shrink-0">
                        Credit Note Preview
                    </Typography.Title>
                    <Flex gap={8} align="center">
                        <Button icon={<ArrowLeftOutlined />} onClick={() => navigate(-1)}>
                            Edit
                        </Button>
                        <Button
                            type="primary"
                            danger
                            icon={<CheckCircleOutlined />}
                            loading={isIssuing}
                            onClick={handleIssueCreditNote}
                        >
                            Issue Credit Note
                        </Button>
                    </Flex>
                </Flex>
                <CreditNoteTemplate
                    formValues={formValues}
                    linkedInvoice={linkedInvoice}
                    reason={reason}
                    reasonDetail={reasonDetail}
                    sellerName={settings?.businessName || ''}
                    sellerPhone={settings?.phone || ''}
                    sellerEmail={settings?.email || ''}
                    sellerState={supplierGstState(settings?.gstNo, settings?.state)}
                    sellerAddress={[
                        settings?.address,
                        settings?.city,
                        settings?.state,
                        settings?.pincode,
                    ]
                        .filter(Boolean)
                        .join(', ')}
                    sellerGstin={settings?.gstNo || ''}
                    logoUrl={settings?.logoUrl}
                    signatureUrl={settings?.signatureUrl}
                />
            </div>
        </Flex>
    );
};

export default CreditNotePreview;
