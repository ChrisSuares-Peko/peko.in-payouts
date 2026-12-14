import { useEffect, useState } from 'react';

import { DownloadOutlined, DownOutlined, ShareAltOutlined, StopOutlined } from '@ant-design/icons';
import { Button, Dropdown, Flex, Spin, Typography } from 'antd';
import { useLocation, useNavigate, useParams } from 'react-router-dom';

import { useAppDispatch } from '@src/hooks/hooks';
import { paths } from '@src/routes/paths';
import { showToast } from '@src/slices/apiSlice';

import CancelDocumentModal from '../components/cancelledInvoices/CancelDocumentModal';
import CancelledBanner from '../components/cancelledInvoices/CancelledBanner';
import RestoreInvoiceModal from '../components/cancelledInvoices/RestoreInvoiceModal';
import PaymentLinkModal from '../components/collectPayment/paymentLink/PaymentLinkModal.tsx';
import ConvertDocumentCard from '../components/documentDetails/ConvertDocumentCard';
import CreditNoteSection from '../components/documentDetails/CreditNoteSection';
import DocumentActionsCard from '../components/documentDetails/DocumentActionsCard';
import DocumentEmptyState from '../components/documentDetails/DocumentEmptyState';
import DocumentTimeline from '../components/documentDetails/DocumentTimeline';
import PaymentSection from '../components/documentDetails/PaymentSection';
import PaymentTimelineAndDetails from '../components/documentDetails/PaymentTimelineAndDetails';
import QuotationTimeline from '../components/documentDetails/QuotationTimeline';
import InvoiceRemindersSection from '../components/documentDetails/reminder/InvoiceRemindersSection';
import ResponsiveHtmlPreview from '../components/documentDetails/ResponsiveHtmlPreview';
import ShareDocumentModal from '../components/documentDetails/ShareDocumentModal';
import OnboardingRequiredModal from '../components/onboarding/OnboardingRequiredModal';
import { INVOICE_COPY_OPTIONS } from '../constants/documentDetails';
import { DOCUMENT_SERVICE } from '../constants/documentService';
import useRestoreInvoice from '../hooks/cancelledInvoices/useRestoreInvoice';
import useDocumentDetails, { buildPdfFileName } from '../hooks/documentDetails/useDocumentDetails';
import useOnboarding from '../hooks/useOnboarding';
import { CollectPaymentKey } from '../types/documentDetails';
import { DOC_LABEL, DocumentType } from '../types/documents';

const ONBOARDING_REQUIRED: CollectPaymentKey[] = ['payment-link'];

interface DocumentDetailsProps {
    documentType: DocumentType;
}

const DocumentDetails = ({ documentType }: DocumentDetailsProps) => {
    const { id } = useParams<{ id: string }>();
    const navigate = useNavigate();
    const location = useLocation();
    const dispatch = useAppDispatch();
    const {
        documentData,
        isLoading,
        downloadPdf,
        isDownloading,
        shareDocument,
        isSharing,
        markAsCompleted,
        isMarkingComplete,
        documentHtml,
        isPreviewLoading,
        paymentHistory,
        creditNotes,
        updateCreditNoteStatus,
        addPayment,
        deletePayment,
        downloadReceipt,
        shareReceipt,
        isDownloadingReceipt,
        isSharingReceipt,
        billerName,
        refetch,
    } = useDocumentDetails(id, documentType);
    // documentType is fixed per route (Invoice.tsx / SalesOrders.tsx / Quotations.tsx each
    // render this page with a hard-coded prop) — this is the single gate for every
    // Invoice-only feature below (copies, cancel, payments, credit notes, reminders).
    const isInvoice = documentType === 'INVOICE';
    const isSalesOrder = documentType === 'SALES_ORDER';
    const isQuotation = documentType === 'QUOTATION';
    const documentLabel = DOC_LABEL[documentType];
    const { checkOnboardingRecord } = useOnboarding();
    const { restoreTarget, isRestoring, openRestore, closeRestore, confirmRestore } =
        useRestoreInvoice(refetch);
    const [activeModal, setActiveModal] = useState<string | null>(null);
    const [loadingKey, setLoadingKey] = useState<CollectPaymentKey | null>(null);
    const [isShareModalOpen, setIsShareModalOpen] = useState(false);
    const [isCancelModalOpen, setIsCancelModalOpen] = useState(false);
    const [isOnboardingRequiredOpen, setIsOnboardingRequiredOpen] = useState(false);
    const [onboardingRecordStatus, setOnboardingRecordStatus] = useState<string | null>(null);

    // A cancelled invoice is read-only: no payments, links, credit notes, sharing or reminders.
    const isCancelled = isInvoice && documentData?.status === 'CANCELLED';
    // A converted quotation / sales order has already become an invoice.
    const isConverted = documentData?.status === 'CONVERTED';
    // Always show/print the number with its prefix (e.g. "INV2027", not "2027").
    const fullDocumentNumber = `${documentData?.prefix ?? ''}${documentData?.documentNumber ?? ''}`;

    const handleSelect = async (key: CollectPaymentKey) => {
        if (ONBOARDING_REQUIRED.includes(key)) {
            setLoadingKey(key);
            const { isOnboarded, recordStatus } = await checkOnboardingRecord();
            setLoadingKey(null);
            if (!isOnboarded) {
                // Same "onboarding required / under review" dialog as Invoicing, instead of
                // silently jumping to a different full page.
                setOnboardingRecordStatus(recordStatus);
                setIsOnboardingRequiredOpen(true);
                return;
            }
        }
        setActiveModal(key);
    };

    // SalesX never creates credit notes itself: redirect to Invoicing's own create-credit-note
    // route; service=SALES lets that page read this SalesX invoice (Invoicing's module filter
    // would report it not found).
    const handleCreateCreditNote = () => {
        const creditedQtyByItemId: Record<string, number> = {};
        // Cancelled credit notes are still listed but no longer credit anything.
        creditNotes
            .filter(cn => cn.status !== 'CANCELLED')
            .forEach(cn => {
                (cn.items || []).forEach(item => {
                    if (!item.itemId) return;
                    creditedQtyByItemId[item.itemId] =
                        (creditedQtyByItemId[item.itemId] || 0) + (parseFloat(item.quantity) || 0);
                });
            });

        const hasCreditableItems = (documentData?.items || []).some(item => {
            if (!item.itemId) return false;
            const original = parseFloat(item.quantity) || 0;
            const credited = creditedQtyByItemId[item.itemId] || 0;
            return original - credited > 0;
        });

        if (!hasCreditableItems) {
            dispatch(
                showToast({
                    description:
                        'This invoice has already been fully credited — there is nothing left to credit.',
                    variant: 'error',
                })
            );
            return;
        }

        navigate(
            `/${paths.invoice.index}/${paths.invoice.creditNoteCreate}?invoiceId=${id}&service=${DOCUMENT_SERVICE}`
        );
    };

    // Arriving from the list's "Send reminder" action: scroll to the Reminders section once the
    // invoice has loaded (the section only renders after that).
    useEffect(() => {
        const shouldScroll = location.hash === '#reminders' && !!documentData?.id;
        const t = shouldScroll
            ? setTimeout(
                  () =>
                      document.getElementById('reminders')?.scrollIntoView({ behavior: 'smooth' }),
                  300
              )
            : undefined;
        return () => clearTimeout(t);
    }, [location.hash, documentData?.id]);

    let previewContent = <DocumentEmptyState />;

    if (isPreviewLoading) {
        previewContent = (
            <Flex
                align="center"
                justify="center"
                className="w-full min-h-[400px] lg:min-h-[720px] bg-[#F8FAFC] rounded-xl"
            >
                <Spin />
            </Flex>
        );
    } else if (documentHtml) {
        previewContent = <ResponsiveHtmlPreview html={documentHtml} title={documentLabel} />;
    }

    const downloadButton = isInvoice ? (
        // Rule 48: pick which copy to print (Original / Duplicate / Triplicate).
        <Dropdown
            trigger={['click']}
            disabled={isDownloading}
            menu={{
                items: INVOICE_COPY_OPTIONS.map(option => ({
                    key: option.key,
                    label: option.label,
                })),
                onClick: ({ key }) => {
                    const option = INVOICE_COPY_OPTIONS.find(o => o.key === key);
                    downloadPdf(
                        id,
                        buildPdfFileName(
                            fullDocumentNumber,
                            documentData?.name,
                            option?.fileSuffix
                        ),
                        option?.key
                    );
                },
            }}
        >
            <Button icon={<DownloadOutlined />} loading={isDownloading}>
                Download PDF <DownOutlined />
            </Button>
        </Dropdown>
    ) : (
        <Button
            icon={<DownloadOutlined />}
            loading={isDownloading}
            onClick={() =>
                downloadPdf(id, buildPdfFileName(fullDocumentNumber, documentData?.name))
            }
        >
            Download PDF
        </Button>
    );

    return (
        <Flex vertical className="w-full pt-3" gap={16}>
            {/* Header */}
            <Flex
                justify="space-between"
                align="center"
                gap={12}
                className="flex-wrap sm:flex-nowrap"
            >
                <Typography.Title level={4} className="!mb-0 shrink-0">
                    {documentLabel} Details
                </Typography.Title>
                <Flex gap={8} align="center" wrap>
                    {downloadButton}
                    {isInvoice && documentData && !isCancelled && (
                        <Button icon={<StopOutlined />} onClick={() => setIsCancelModalOpen(true)}>
                            Cancel Invoice
                        </Button>
                    )}
                    {!isQuotation && !isCancelled && (
                        <Button
                            type="primary"
                            danger
                            icon={<ShareAltOutlined />}
                            loading={isSharing}
                            onClick={() => setIsShareModalOpen(true)}
                        >
                            {`Share ${documentLabel}`}
                        </Button>
                    )}
                </Flex>
            </Flex>

            {isCancelled && (
                <CancelledBanner
                    documentLabel="Invoice"
                    cancelReason={documentData?.cancelReason}
                    cancelRemark={documentData?.cancelRemark}
                    cancelledAt={documentData?.cancelledAt ?? documentData?.updatedAt}
                    onRestore={() =>
                        documentData &&
                        openRestore({ id: documentData.id, number: fullDocumentNumber })
                    }
                    isRestoring={isRestoring}
                />
            )}

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                {/* Left: Document preview */}
                <div>{previewContent}</div>

                {/* Right: Actions & Details */}
                <Flex vertical gap={16}>
                    {isQuotation ? (
                        <>
                            <Flex gap={12}>
                                <Button
                                    className="flex-1"
                                    icon={<ShareAltOutlined />}
                                    loading={isSharing}
                                    onClick={() => setIsShareModalOpen(true)}
                                >
                                    Send to Customer
                                </Button>
                                {/* Same as Invoicing: a quotation can be converted to an invoice
                                    any number of times (its status still shows Converted). */}
                                <Button
                                    type="primary"
                                    danger
                                    className="flex-1"
                                    onClick={() =>
                                        navigate(
                                            `/${paths.sales.index}/${paths.sales.invoices}/${paths.sales.createInvoice}`,
                                            { state: { fromQuotationId: id } }
                                        )
                                    }
                                >
                                    Convert to Invoice
                                </Button>
                            </Flex>

                            <QuotationTimeline documentData={documentData} />
                        </>
                    ) : (
                        <>
                            {/* Like a quotation, a sales order can be converted any number of times. */}
                            {isSalesOrder && (
                                <ConvertDocumentCard
                                    title="Convert to Invoice"
                                    description="Turn this sales order into an invoice to bill your customer."
                                    onConvert={() =>
                                        navigate(
                                            `/${paths.sales.index}/${paths.sales.invoices}/${paths.sales.createInvoice}`,
                                            { state: { fromSalesOrderId: id } }
                                        )
                                    }
                                />
                            )}

                            {isInvoice && !isCancelled && documentData?.status !== 'PAID' && (
                                <DocumentActionsCard
                                    isGeneratingLink={loadingKey === 'payment-link'}
                                    onGeneratePaymentLink={() => handleSelect('payment-link')}
                                    documentStatus={documentData?.status}
                                />
                            )}

                            <DocumentTimeline
                                documentData={documentData}
                                documentType={documentType}
                            />
                        </>
                    )}

                    {/* Invoice-only: paid-vs-total progress, payment history, delete, receipts */}
                    {isInvoice && (
                        <PaymentSection
                            documentTotal={Number(
                                documentData?.originalTotalAmount ?? documentData?.totalAmount ?? 0
                            )}
                            totalPaid={Number(
                                documentData?.originalAmountPaid ?? documentData?.amountPaid ?? 0
                            )}
                            amountDue={Number(
                                documentData?.originalAmountDue ?? documentData?.amountDue ?? 0
                            )}
                            currency={documentData?.currency ?? 'INR'}
                            paymentHistory={paymentHistory}
                            onAddPayment={values =>
                                addPayment({ ...values, amount: Number(values.amount) })
                            }
                            onDeletePayment={deletePayment}
                            onDownloadReceipt={downloadReceipt}
                            onShareReceipt={shareReceipt}
                            isDownloadingReceipt={isDownloadingReceipt}
                            isSharingReceipt={isSharingReceipt}
                            receiptContext={{
                                documentNo: fullDocumentNumber,
                                currency: documentData?.currency ?? 'INR',
                                customerName: documentData?.name ?? '',
                                customerEmail: documentData?.email ?? '',
                                customerPhone: documentData?.phoneNumber ?? '',
                                billerName,
                            }}
                            isLoading={isLoading}
                            isCancelled={isCancelled}
                        />
                    )}

                    {/* Invoice-only: credit notes (status editable here; create redirects to Invoicing) */}
                    {isInvoice && (
                        <CreditNoteSection
                            creditNotes={creditNotes}
                            onCreateCreditNote={handleCreateCreditNote}
                            onUpdateStatus={updateCreditNoteStatus}
                            onCreditNoteCancelled={refetch}
                            canCreate={!isCancelled}
                        />
                    )}

                    <PaymentTimelineAndDetails
                        documentData={documentData}
                        documentLabel={documentLabel}
                        onMarkCompleted={
                            isSalesOrder && documentData?.status !== 'COMPLETED' && !isConverted
                                ? () => markAsCompleted(documentData?.id)
                                : undefined
                        }
                        isMarkingComplete={isMarkingComplete}
                        isLoading={isLoading}
                    />
                </Flex>
            </div>

            {isInvoice && documentData?.id && (
                // Anchor for the list's "Send reminder" action (…/invoice-details/:id#reminders).
                <div id="reminders" />
            )}
            {isInvoice && !isCancelled && documentData?.id && (
                <InvoiceRemindersSection
                    key={documentData.id}
                    invoiceId={Number(documentData.id)}
                    status={documentData?.status}
                    invoiceDetails={{
                        invoiceNo: fullDocumentNumber,
                        dueDate: documentData?.dueDate,
                    }}
                    paymentDetails={{ amountDue: documentData?.amountDue }}
                    recipientDetails={{
                        customerName: documentData?.name,
                        customerPhone: documentData?.phoneNumber,
                        customerEmail: documentData?.email,
                    }}
                />
            )}

            <PaymentLinkModal
                open={activeModal === 'payment-link'}
                onCancel={() => setActiveModal(null)}
                documentData={{
                    id: documentData?.id ? Number(documentData.id) : undefined,
                    amount: documentData?.amountDue,
                    customerName: documentData?.name,
                    customerPhone: documentData?.phoneNumber,
                }}
            />

            <OnboardingRequiredModal
                open={isOnboardingRequiredOpen}
                onClose={() => setIsOnboardingRequiredOpen(false)}
                onboardingStatus={onboardingRecordStatus}
            />

            <ShareDocumentModal
                open={isShareModalOpen}
                onClose={() => setIsShareModalOpen(false)}
                customerEmail={isSalesOrder ? '' : documentData?.email}
                onSend={recipients => shareDocument(id, recipients)}
                isSending={isSharing}
                isSingleRecipient={!isInvoice}
                documentLabel={documentLabel}
            />

            {isInvoice && (
                <>
                    <CancelDocumentModal
                        open={isCancelModalOpen}
                        documentId={documentData?.id ?? null}
                        documentNumber={fullDocumentNumber}
                        documentType="INVOICE"
                        onClose={() => setIsCancelModalOpen(false)}
                        onCancelled={refetch}
                    />

                    <RestoreInvoiceModal
                        open={!!restoreTarget}
                        invoiceNumber={restoreTarget?.number}
                        isRestoring={isRestoring}
                        onClose={closeRestore}
                        onConfirm={confirmRestore}
                    />
                </>
            )}
        </Flex>
    );
};

export default DocumentDetails;
