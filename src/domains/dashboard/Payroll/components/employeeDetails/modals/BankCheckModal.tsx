import React, { useRef, useState } from 'react';

import { CheckCircleFilled, CloseCircleFilled, ExclamationCircleFilled } from '@ant-design/icons';
import { Button, Col, Flex, Modal, Row, Spin, Typography } from 'antd';

import { useBankCheckApi } from '../../../hooks/employeeProfileHooks/useBankCheckApi';
import { BankCheckFormPayload, BankCheckResult } from '../../../types/employeeprofile/types';

const { Text } = Typography;

const CONFIRM_TITLE = 'Do you want to proceed with a real-time bank validation?';
const CONFIRM_TEXT = 'The beneficiary may receive a ₹1 credit in their bank account.';

const ICON_STYLE = { fontSize: 56 };
const COLORS = { success: '#16a34a', warning: '#f59e0b', error: '#dc2626' };

type Props = {
    open: boolean;
    /** 'form': Add/Edit bank account form. 'saved': "Verify with bank" on a saved account. */
    mode: 'form' | 'saved';
    /** The form's values (form mode). */
    formValues?: BankCheckFormPayload;
    /** The saved account (saved mode). */
    bankId?: string;
    /** Back to where HR came from; nothing was saved. */
    onClose: () => void;
    /** An account was saved (verified, or saved without verifying): close everything and reload. */
    onSaved: () => void;
    /** Form mode only: saves the form's account as not verified. Resolves true when saved. */
    onSaveWithoutVerifying?: () => Promise<boolean>;
};

type Step = 'confirm' | 'checking' | 'result';

type Detail = { label: string; value?: React.ReactNode };

const isBlank = (value: React.ReactNode) => value === null || value === undefined || value === '';

// Two columns of small grey labels above their values.
const DetailGrid = ({ items }: { items: Detail[] }) => (
    <Row gutter={[24, 20]} className="w-full mt-6">
        {items.map(({ label, value }) => (
            <Col key={label} xs={24} sm={12}>
                <Flex vertical gap={6}>
                    <Text className="text-xs text-gray-500">{label}</Text>
                    <Text className="font-medium break-words">{isBlank(value) ? '-' : value}</Text>
                </Flex>
            </Col>
        ))}
    </Row>
);

// Centered icon, headline, one line of explanation, then the details.
const ResultBody = ({
    outcome,
    icon,
    headline,
    description,
    items = [],
}: {
    outcome: string;
    icon: React.ReactNode;
    headline: string;
    description?: React.ReactNode;
    items?: Detail[];
}) => (
    <Flex
        vertical
        align="center"
        className="pt-4 pb-2"
        data-testid="bank-verify-result"
        data-outcome={outcome}
    >
        {icon}
        <Text className="text-xl font-medium text-center mt-4" data-testid="bank-verify-headline">
            {headline}
        </Text>
        {description && (
            <Text
                className="text-sm text-center mt-2"
                style={{ color: '#535862' }}
                data-testid="bank-verify-reason"
            >
                {description}
            </Text>
        )}
        {items.length > 0 && <DetailGrid items={items} />}
    </Flex>
);

const percent = (score?: number | null) =>
    score === null || score === undefined ? null : `${score}%`;

const BankCheckModal = ({
    open,
    mode,
    formValues,
    bankId,
    onClose,
    onSaved,
    onSaveWithoutVerifying,
}: Props) => {
    const { checkFromForm, checkSaved, saveWithBankName } = useBankCheckApi();
    const [step, setStep] = useState<Step>('confirm');
    const [result, setResult] = useState<BankCheckResult | null>(null);
    const [busy, setBusy] = useState(false);
    // A second click before React re-renders must not start a second check (₹1 each).
    const inFlight = useRef(false);

    const runOnce = async (task: () => Promise<void>) => {
        if (inFlight.current) return;
        inFlight.current = true;
        setBusy(true);
        try {
            await task();
        } finally {
            inFlight.current = false;
            setBusy(false);
        }
    };

    const proceed = () =>
        runOnce(async () => {
            setStep('checking');
            const data =
                mode === 'form' && formValues
                    ? await checkFromForm(formValues)
                    : await checkSaved(bankId || '');
            if (!data) {
                // The server refused the request (its message is shown as a toast), e.g. a
                // duplicate account or a check already running: nothing was checked.
                if (mode === 'form') onClose();
                else setStep('confirm');
                return;
            }
            setResult(data);
            setStep('result');
        });

    const saveWithoutVerifying = () =>
        runOnce(async () => {
            if (!onSaveWithoutVerifying) return;
            const saved = await onSaveWithoutVerifying();
            if (saved) onSaved();
        });

    const saveUnderBankName = () =>
        runOnce(async () => {
            if (!result?.attemptId) return;
            const data = await saveWithBankName(result.attemptId);
            // Saved under the bank's name as verified: close, the card shows the tick.
            if (data) onSaved();
        });

    // The cross: back to the form with nothing saved, unless the check already saved.
    const handleCross = () => {
        if (busy) return;
        if (result?.saved) onSaved();
        else onClose();
    };

    const isForm = mode === 'form';

    let title: React.ReactNode = null;
    let body: React.ReactNode = null;
    let buttons: React.ReactNode[] = [];

    if (step === 'confirm') {
        title = <span className="font-medium">{CONFIRM_TITLE}</span>;
        body = (
            <Text className="text-sm block" data-testid="bank-verify-ask">
                {CONFIRM_TEXT}
            </Text>
        );
        buttons = [
            <Button
                key="proceed"
                type="primary"
                danger
                className="px-5"
                data-testid="bank-verify-proceed"
                loading={busy}
                disabled={busy}
                onClick={proceed}
            >
                Proceed
            </Button>,
            isForm ? (
                <Button
                    key="skip"
                    data-testid="bank-verify-skip"
                    disabled={busy}
                    onClick={saveWithoutVerifying}
                >
                    Save without verifying
                </Button>
            ) : (
                <Button key="cancel" data-testid="bank-verify-cancel" disabled={busy} onClick={onClose}>
                    Cancel
                </Button>
            ),
        ];
    } else if (step === 'checking') {
        body = (
            <Flex vertical align="center" gap={16} className="py-8" data-testid="bank-verify-checking">
                <Spin size="large" />
                <Text className="text-base font-medium">Verifying with the bank</Text>
            </Flex>
        );
    } else if (result) {
        const closeButton = (
            <Button
                key="close"
                data-testid="bank-verify-cancel"
                onClick={result.saved ? onSaved : onClose}
            >
                Close
            </Button>
        );
        const tryAgainButton = (
            <Button
                key="retry"
                type="primary"
                danger
                className="px-5"
                data-testid="bank-verify-retry"
                loading={busy}
                disabled={busy}
                onClick={proceed}
            >
                Try again
            </Button>
        );

        if (result.result === 'VERIFIED') {
            const d = result.details;
            body = (
                <ResultBody
                    outcome="verified"
                    icon={<CheckCircleFilled style={{ ...ICON_STYLE, color: COLORS.success }} />}
                    headline="Bank account verified"
                    items={[
                        { label: 'Name at Bank', value: d?.nameAtBank },
                        { label: 'Name Match', value: percent(d?.nameMatchScore) },
                        { label: 'Bank', value: d?.bankName },
                        { label: 'IFSC Code', value: d?.ifscCode },
                        { label: 'Bank Reference (UTR)', value: d?.utr },
                    ]}
                />
            );
            buttons = [
                <Button
                    key="done"
                    type="primary"
                    danger
                    className="px-5"
                    data-testid="bank-verify-done"
                    onClick={onSaved}
                >
                    Done
                </Button>,
            ];
        } else if (result.result === 'NAME_MISMATCH') {
            body = (
                <ResultBody
                    outcome="name_differs"
                    icon={<ExclamationCircleFilled style={{ ...ICON_STYLE, color: COLORS.warning }} />}
                    headline="Account verified but name mismatched."
                    items={[
                        { label: 'Name Entered', value: result.nameEntered },
                        { label: 'Name at Bank', value: result.nameAtBank },
                        { label: 'Name Match', value: percent(result.nameMatchScore) },
                    ]}
                />
            );
            const canUseBankName = isForm && result.attemptId && result.nameAtBank;
            buttons = isForm
                ? [
                      canUseBankName ? (
                          <Button
                              key="use-bank-name"
                              type="primary"
                              danger
                              data-testid="bank-verify-use-bank-name"
                              loading={busy}
                              disabled={busy}
                              onClick={saveUnderBankName}
                          >
                              Use the bank&apos;s name
                          </Button>
                      ) : null,
                      <Button
                          key="edit"
                          // The only button when the bank's name can't be used.
                          type={canUseBankName ? 'default' : 'primary'}
                          danger={!canUseBankName}
                          data-testid="bank-verify-edit"
                          disabled={busy}
                          onClick={onClose}
                      >
                          Edit details
                      </Button>,
                  ]
                : [closeButton];
        } else if (result.result === 'INVALID') {
            body = (
                <ResultBody
                    outcome="invalid"
                    icon={<CloseCircleFilled style={{ ...ICON_STYLE, color: COLORS.error }} />}
                    headline="Bank account is not valid"
                    description={result.reason}
                    items={[
                        { label: 'Account Number', value: result.accountNumber },
                        { label: 'IFSC Code', value: result.ifscCode },
                    ]}
                />
            );
            buttons = isForm
                ? [
                      <Button
                          key="edit"
                          type="primary"
                          danger
                          className="px-5"
                          data-testid="bank-verify-edit"
                          onClick={onClose}
                      >
                          Edit details
                      </Button>,
                  ]
                : [closeButton];
        } else {
            body = (
                <ResultBody
                    outcome="unavailable"
                    icon={<ExclamationCircleFilled style={{ ...ICON_STYLE, color: COLORS.warning }} />}
                    headline="Could not verify right now"
                    description={result.reason}
                />
            );
            buttons = isForm
                ? [
                      tryAgainButton,
                      <Button
                          key="skip"
                          data-testid="bank-verify-skip"
                          disabled={busy}
                          onClick={saveWithoutVerifying}
                      >
                          Save without verifying
                      </Button>,
                  ]
                : [tryAgainButton, closeButton];
        }
    }

    return (
        <Modal
            open={open}
            title={title}
            centered
            width={step === 'result' ? 560 : 440}
            onCancel={handleCross}
            closable={!busy}
            maskClosable={false}
            keyboard={!busy}
            destroyOnClose
            footer={
                buttons.length ? (
                    <Flex className="w-full" wrap justify="flex-end" gap={10}>
                        {buttons}
                    </Flex>
                ) : null
            }
        >
            {body}
        </Modal>
    );
};

export default BankCheckModal;
