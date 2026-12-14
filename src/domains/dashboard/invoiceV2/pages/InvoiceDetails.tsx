import { useEffect, useRef, useState } from 'react';

import { DownloadOutlined, DownOutlined, ShareAltOutlined, StopOutlined } from '@ant-design/icons';
import { Button, Dropdown, Flex, Spin, Typography } from 'antd';
import { useLocation, useNavigate, useParams } from 'react-router-dom';

import { useAppDispatch } from '@src/hooks/hooks';
import { useAppSelector } from '@src/hooks/store';
import { paths } from '@src/routes/paths';
import { showToast } from '@src/slices/apiSlice';

import { getBankAccountsApi } from '../api/manageBankAccount';
import CancelDocumentModal from '../components/cancelledInvoices/CancelDocumentModal';
import CancelledBanner from '../components/cancelledInvoices/CancelledBanner';
import RestoreInvoiceModal from '../components/cancelledInvoices/RestoreInvoiceModal';
import InvoiceRemindersSection from '../components/invoice/view/InvoiceRemindersSection';
import BankTransferModal from '../components/invoiceDetails/BankTransferModal';
import CreditNoteSection from '../components/invoiceDetails/CreditNoteSection';
import ENACHMandateModal from '../components/invoiceDetails/eNACHMandate/ENACHMandateModal';
import InvoiceActionsCard from '../components/invoiceDetails/InvoiceActionsCard';
import InvoiceEmptyState from '../components/invoiceDetails/InvoiceEmptyState';
import InvoiceTimeline from '../components/invoiceDetails/InvoiceTimeline';
import PaymentLinkModal from '../components/invoiceDetails/PaymentLinkModal.tsx';
import PaymentSection from '../components/invoiceDetails/PaymentSection';
import PaymentTimelineAndDetails from '../components/invoiceDetails/PaymentTimelineAndDetails';
import QuotationDetailsPanel from '../components/invoiceDetails/QuotationDetailsPanel';
import ResponsiveHtmlPreview from '../components/invoiceDetails/ResponsiveHtmlPreview';
import ShareInvoiceModal from '../components/invoiceDetails/ShareInvoiceModal';
import SendUPICollectModal from '../components/invoiceDetails/upiCollect/SendUPICollectModal';
import VirtualAccountModal from '../components/invoiceDetails/VirtualAccountModal';
import ManageBankAccountsModal from '../components/manageBankAccounts/ManageBankAccountsModal';
import OnboardingModal from '../components/onboarding/OnboardingModal';
import OnboardingRequiredModal from '../components/onboarding/OnboardingRequiredModal';
import { INVOICE_COPY_OPTIONS } from '../constants/invoiceDetails';
import useRestoreInvoice from '../hooks/cancelledInvoices/useRestoreInvoice';
import useInvoiceDetails, { buildPdfFileName } from '../hooks/invoiceDetails/useInvoiceDetails';
import useOnboarding from '../hooks/useOnboarding';
import { CollectPaymentKey } from '../types/invoiceDetails';
import { DomesticAccount } from '../types/ManageBankAccounts';
import { PaymentLinkActivation } from '../types/onboarding';

const ONBOARDING_REQUIRED = ['payment-link'];

const InvoiceDetails = () => {
    const { id } = useParams<{ id: string }>();
    const navigate = useNavigate();
    const location = useLocation();
    const dispatch = useAppDispatch();
    const { id: userId, role } = useAppSelector(state => state.reducer.auth);
    const {
        invoiceData,
        isLoading,
        isPreviewLoading,
        downloadPdf,
        isDownloading,
        sendEmail,
        isSendingEmail,
        invoiceHtml,
        paymentHistory,
        creditNotes,
        addPayment,
        deletePayment,
        updateCreditNoteStatus,
        downloadReceipt,
        shareReceipt,
        isDownloadingReceipt,
        isSharingReceipt,
        billerName,
        refetchInvoice,
    } = useInvoiceDetails(id);
    const { checkOnboardingStatus } = useOnboarding();
    const { restoreTarget, isRestoring, openRestore, closeRestore, confirmRestore } =
        useRestoreInvoice(refetchInvoice);
    const [isCancelModalOpen, setIsCancelModalOpen] = useState(false);

    const [activeModal, setActiveModal] = useState<string | null>(null);
    const [isBankAccountsOpen, setIsBankAccountsOpen] = useState(false);
    const [openAddDomesticForm, setOpenAddDomesticForm] = useState(false);
    const [loadingMethod, setLoadingMethod] = useState<CollectPaymentKey | null>(null);
    const [cachedOnboardingStatus, setCachedOnboardingStatus] = useState<boolean | null>(null);
    const [kybStatus, setKybStatus] = useState<PaymentLinkActivation['kybStatus']>(null);
    const [isOnboardingRequiredOpen, setIsOnboardingRequiredOpen] = useState(false);
    const [primaryAccount, setPrimaryAccount] = useState<DomesticAccount | null>(null);
    const hasFetchedBank = useRef(false);
    const [isShareModalOpen, setIsShareModalOpen] = useState(false);

    const handleSelect = async (key: CollectPaymentKey) => {
        if (loadingMethod) return;

        if (key === 'bank') {
            if (!hasFetchedBank.current) {
                setLoadingMethod('bank');
                try {
                    const resp = await getBankAccountsApi({ userId, userType: role });
                    if (resp && resp.status) {
                        const accounts: DomesticAccount[] = resp.data ?? [];
                        setPrimaryAccount(
                            accounts.find(a => a.default === 1) ?? accounts[0] ?? null
                        );
                    }
                    hasFetchedBank.current = true;
                } finally {
                    setLoadingMethod(null);
                }
            }
            setActiveModal('bank');
            return;
        }

        if (ONBOARDING_REQUIRED.includes(key)) {
            let isOnboarded = cachedOnboardingStatus;
            if (isOnboarded === null) {
                setLoadingMethod(key);
                try {
                    const result = await checkOnboardingStatus();
                    ({ isOnboarded } = result);
                    setCachedOnboardingStatus(isOnboarded);
                    setKybStatus(result.kybStatus);
                } finally {
                    setLoadingMethod(null);
                }
            }
            if (!isOnboarded) {
                // Same "onboarding required / under review" dialog as Collect Payment, instead of
                // silently jumping to a different full page.
                setIsOnboardingRequiredOpen(true);
                return;
            }
        }
        setActiveModal(key);
    };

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

        const hasCreditableItems = (invoiceData?.items || []).some(item => {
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

        navigate(`/${paths.invoice.index}/${paths.invoice.creditNoteCreate}?invoiceId=${id}`);
    };

    let previewContent = <InvoiceEmptyState />;

    if (isPreviewLoading) {
        previewContent = (
            <Flex align="center" justify="center" className="w-full min-h-[720px] bg-[#F8FAFC]">
                <Spin />
            </Flex>
        );
    } else if (invoiceHtml) {
        previewContent = <ResponsiveHtmlPreview html={invoiceHtml} />;
    }

    const isQuotationMode = invoiceData?.documentType === 'QUOTATION';

    // Arriving from the list's "Send reminder" action: scroll to the Reminders section once the
    // invoice has loaded (the section only renders after that).
    useEffect(() => {
        const shouldScroll = location.hash === '#reminders' && !!invoiceData?.id;
        const t = shouldScroll
            ? setTimeout(
                  () =>
                      document.getElementById('reminders')?.scrollIntoView({ behavior: 'smooth' }),
                  300
              )
            : undefined;
        return () => clearTimeout(t);
    }, [location.hash, invoiceData?.id]);
    // Always show/print the number with its prefix (e.g. "INV2027", not "2027").
    const fullInvoiceNumber = `${invoiceData?.prefix ?? ''}${invoiceData?.invoiceNumber ?? ''}`;
    // A cancelled invoice is read-only: no payments, links, credit notes, sharing or reminders.
    const isCancelled = !isQuotationMode && invoiceData?.status === 'CANCELLED';
    const invoiceNumberLabel = `${invoiceData?.prefix ?? ''}${invoiceData?.invoiceNumber ?? ''}`;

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
                    {isQuotationMode ? 'Quotation Details' : 'Invoice Details'}
                </Typography.Title>
                <Flex gap={8} align="center">
                    {isQuotationMode ? (
                        <Button
                            icon={<DownloadOutlined />}
                            loading={isDownloading}
                            onClick={() =>
                                downloadPdf(
                                    id,
                                    buildPdfFileName(fullInvoiceNumber, invoiceData?.name)
                                )
                            }
                        >
                            Download PDF
                        </Button>
                    ) : (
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
                                            fullInvoiceNumber,
                                            invoiceData?.name,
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
                    )}
                    {!isQuotationMode && invoiceData && !isCancelled && (
                        <Button icon={<StopOutlined />} onClick={() => setIsCancelModalOpen(true)}>
                            Cancel Invoice
                        </Button>
                    )}
                    {!isQuotationMode && !isCancelled && (
                        <Button
                            type="primary"
                            danger
                            icon={<ShareAltOutlined />}
                            onClick={() => setIsShareModalOpen(true)}
                        >
                            Share Invoice
                        </Button>
                    )}
                </Flex>
            </Flex>

            {isCancelled && (
                <CancelledBanner
                    documentLabel="Invoice"
                    cancelReason={invoiceData?.cancelReason}
                    cancelRemark={invoiceData?.cancelRemark}
                    cancelledAt={invoiceData?.cancelledAt ?? invoiceData?.updatedAt}
                    onRestore={() =>
                        invoiceData &&
                        openRestore({ id: invoiceData.id, number: invoiceNumberLabel })
                    }
                    isRestoring={isRestoring}
                />
            )}

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                {/* Left: document preview */}
                <div>{previewContent}</div>

                {/* Right: Actions & Details */}
                <Flex vertical gap={16}>
                    {isQuotationMode ? (
                        <QuotationDetailsPanel
                            invoiceData={invoiceData}
                            isLoading={isLoading}
                            onSendQuotation={() => setIsShareModalOpen(true)}
                            isSending={isSendingEmail}
                        >
                            <PaymentTimelineAndDetails
                                invoiceData={invoiceData}
                                isLoading={isLoading}
                            />
                        </QuotationDetailsPanel>
                    ) : (
                        <>
                            {!isCancelled && (
                                <InvoiceActionsCard
                                    isGeneratingLink={loadingMethod === 'payment-link'}
                                    onGeneratePaymentLink={() => handleSelect('payment-link')}
                                    invoiceStatus={invoiceData?.status}
                                />
                            )}

                            <InvoiceTimeline invoiceData={invoiceData} />

                            <PaymentSection
                                invoiceTotal={Number(
                                    invoiceData?.originalTotalAmount ??
                                        invoiceData?.totalAmount ??
                                        0
                                )}
                                totalPaid={Number(
                                    invoiceData?.originalAmountPaid ?? invoiceData?.amountPaid ?? 0
                                )}
                                amountDue={Number(
                                    invoiceData?.originalAmountDue ?? invoiceData?.amountDue ?? 0
                                )}
                                currency={invoiceData?.currency ?? 'INR'}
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
                                    invoiceNo: fullInvoiceNumber,
                                    currency: invoiceData?.currency ?? 'INR',
                                    customerName: invoiceData?.name ?? '',
                                    customerEmail: invoiceData?.email ?? '',
                                    customerPhone: invoiceData?.phoneNumber ?? '',
                                    billerName,
                                }}
                                isLoading={isLoading}
                                isCancelled={isCancelled}
                            />

                            <CreditNoteSection
                                creditNotes={creditNotes}
                                onCreateCreditNote={handleCreateCreditNote}
                                onUpdateStatus={updateCreditNoteStatus}
                                onCreditNoteCancelled={refetchInvoice}
                                canCreate={!isCancelled}
                            />

                            <PaymentTimelineAndDetails
                                invoiceData={invoiceData}
                                isLoading={isLoading}
                            />
                        </>
                    )}
                </Flex>
            </div>

            {!isQuotationMode && invoiceData?.id && (
                // Anchor for the list's "Send reminder" action (…/invoice-details/:id#reminders).
                <div id="reminders" />
            )}
            {!isQuotationMode && !isCancelled && invoiceData?.id && (
                <InvoiceRemindersSection
                    key={invoiceData.id}
                    invoiceId={Number(invoiceData.id)}
                    status={invoiceData?.status}
                    invoiceDetails={{
                        invoiceNo: fullInvoiceNumber,
                        dueDate: invoiceData?.dueDate,
                    }}
                    paymentDetails={{ amountDue: invoiceData?.amountDue }}
                    recipientDetails={{
                        customerName: invoiceData?.name,
                        customerPhone: invoiceData?.phoneNumber,
                        customerEmail: invoiceData?.email,
                    }}
                />
            )}

            <PaymentLinkModal
                open={activeModal === 'payment-link'}
                onCancel={() => setActiveModal(null)}
                invoiceData={{
                    id: invoiceData?.id ? Number(invoiceData.id) : undefined,
                    amount: invoiceData?.amountDue,
                    customerName: invoiceData?.name,
                    customerPhone: invoiceData?.phoneNumber,
                }}
            />

            <SendUPICollectModal
                open={activeModal === 'upi'}
                onCancel={() => setActiveModal(null)}
                onSuccess={() => setActiveModal(null)}
                onSwitchToPaymentLink={() => setActiveModal('payment-link')}
                invoiceData={{ amount: invoiceData?.amountDue }}
            />

            <BankTransferModal
                open={activeModal === 'bank'}
                onCancel={() => setActiveModal(null)}
                details={primaryAccount}
                onAddBankAccount={() => {
                    setActiveModal(null);
                    setOpenAddDomesticForm(true);
                    setIsBankAccountsOpen(true);
                }}
            />

            <ENACHMandateModal
                open={activeModal === 'enach'}
                onCancel={() => setActiveModal(null)}
                onSuccess={() => setActiveModal(null)}
                invoiceData={{
                    customerName: invoiceData?.name,
                    customerEmail: invoiceData?.email,
                    customerPhone: invoiceData?.phoneNumber,
                }}
            />

            <VirtualAccountModal
                open={activeModal === 'virtual-iban'}
                onCancel={() => setActiveModal(null)}
                details={{
                    invoiceNo: fullInvoiceNumber || undefined,
                    companyName: invoiceData?.name,
                }}
            />

            <OnboardingRequiredModal
                open={isOnboardingRequiredOpen}
                onClose={() => setIsOnboardingRequiredOpen(false)}
                kybStatus={kybStatus}
            />

            <OnboardingModal
                open={activeModal === 'currency-account'}
                onCancel={() => setActiveModal(null)}
                type="currency-account"
            />

            <ManageBankAccountsModal
                open={isBankAccountsOpen}
                onClose={() => {
                    setIsBankAccountsOpen(false);
                    setOpenAddDomesticForm(false);
                    hasFetchedBank.current = false;
                }}
                virtualAccounts={[]}
                isVirtualAccountsLoading={false}
                openAddForm={openAddDomesticForm}
            />

            <ShareInvoiceModal
                open={isShareModalOpen}
                onClose={() => setIsShareModalOpen(false)}
                customerEmail={invoiceData?.email}
                onSend={recipients => sendEmail(id, recipients)}
                isSending={isSendingEmail}
                isQuotation={isQuotationMode}
            />

            <CancelDocumentModal
                open={isCancelModalOpen}
                documentId={invoiceData?.id ?? null}
                documentNumber={invoiceNumberLabel}
                documentType="INVOICE"
                onClose={() => setIsCancelModalOpen(false)}
                onCancelled={refetchInvoice}
            />

            <RestoreInvoiceModal
                open={!!restoreTarget}
                invoiceNumber={restoreTarget?.number}
                isRestoring={isRestoring}
                onClose={closeRestore}
                onConfirm={confirmRestore}
            />
        </Flex>
    );
};

export default InvoiceDetails;
