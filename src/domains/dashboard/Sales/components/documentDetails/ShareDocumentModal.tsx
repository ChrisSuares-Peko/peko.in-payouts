import { useEffect, useState } from 'react';

import { CloseCircleOutlined, MailOutlined } from '@ant-design/icons';
import { Button, Flex, Input, Modal, Tag, Typography } from 'antd';

interface ShareDocumentModalProps {
    open: boolean;
    onClose: () => void;
    customerEmail?: string;
    // Quotation / sales order: a single address. Invoice: every address, sent as one email.
    // Resolves true once sent — the modal stays open (showing the error) otherwise.
    onSend: (recipients: string | string[]) => Promise<boolean>;
    isSending: boolean;
    // Several recipients are only supported for invoices.
    isSingleRecipient?: boolean;
    documentLabel?: string;
}

const MAX_RECIPIENTS = 10;
const EMAIL_PATTERN = /^[a-zA-Z0-9._-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/;

const ShareDocumentModal = ({
    open,
    onClose,
    customerEmail = '',
    onSend,
    isSending,
    isSingleRecipient = false,
    documentLabel = 'Document',
}: ShareDocumentModalProps) => {
    // Single recipient: the address to send to. Invoice: the address being typed before "Add".
    const [email, setEmail] = useState(customerEmail);
    const [recipients, setRecipients] = useState<string[]>([]);
    const [error, setError] = useState('');

    useEffect(() => {
        if (!open) return;
        setEmail(isSingleRecipient ? customerEmail : '');
        setRecipients(customerEmail ? [customerEmail] : []);
        setError('');
    }, [open, customerEmail, isSingleRecipient]);

    const validateEmail = () => {
        if (!EMAIL_PATTERN.test(email)) {
            setError('Invalid email format');
            setTimeout(() => setError(''), 3000);
            return false;
        }
        setError('');
        return true;
    };

    const isAdded = (value: string) =>
        recipients.some(r => r.toLowerCase() === value.toLowerCase());
    const isAtLimit = recipients.length >= MAX_RECIPIENTS;

    // Why `value` can't be added, or '' when it can.
    const getAddError = (value: string) => {
        if (!EMAIL_PATTERN.test(value)) return 'Invalid email format';
        if (isAdded(value)) return 'Already added';
        if (isAtLimit) return `You can add up to ${MAX_RECIPIENTS} email addresses`;
        return '';
    };

    const handleAdd = () => {
        const value = email.trim();
        if (!value) return;
        const addError = getAddError(value);
        if (addError) {
            setError(addError);
            return;
        }
        setRecipients(prev => [...prev, value]);
        setEmail('');
        setError('');
    };

    const handleRemove = (value: string) => {
        setRecipients(prev => prev.filter(r => r !== value));
        setError('');
    };

    const handleClose = () => {
        setEmail(customerEmail);
        setError('');
        onClose();
    };

    // Close only after the send succeeds, so the button's loading state is visible meanwhile.
    const sendAndClose = async (toSend: string | string[]) => {
        if (await onSend(toSend)) handleClose();
    };

    const handleSend = () => {
        if (isSingleRecipient) {
            if (!validateEmail()) return;
            sendAndClose(email);
            return;
        }
        // A typed address that wasn't added yet still goes out, so it isn't silently dropped.
        let toSend = recipients;
        const pending = email.trim();
        if (pending && !isAdded(pending)) {
            const addError = getAddError(pending);
            if (addError) {
                setError(addError);
                return;
            }
            toSend = [...recipients, pending];
        }
        if (toSend.length === 0) {
            setError('Add at least one email address');
            return;
        }
        sendAndClose(toSend);
    };

    const errorText = error && (
        <Typography.Text className="text-xs" type="danger">
            <CloseCircleOutlined /> {error}
        </Typography.Text>
    );

    return (
        <Modal
            title={
                <span>
                    <MailOutlined className="mr-2" />
                    Send {documentLabel}
                </span>
            }
            open={open}
            onCancel={handleClose}
            closable={!isSending}
            maskClosable={!isSending}
            keyboard={!isSending}
            footer={null}
            width={480}
            centered
            destroyOnHidden
            styles={{ content: { borderRadius: 16, overflow: 'hidden' } }}
        >
            <div className="pt-2">
                {isSingleRecipient ? (
                    <>
                        <Input
                            value={email}
                            onChange={e => setEmail(e.target.value)}
                            onBlur={validateEmail}
                            placeholder="Enter Email Address"
                            className="mb-2"
                            disabled={isSending}
                        />
                        {errorText}
                    </>
                ) : (
                    <>
                        <Flex gap={8}>
                            <Input
                                value={email}
                                onChange={e => {
                                    setEmail(e.target.value);
                                    setError('');
                                }}
                                onPressEnter={handleAdd}
                                placeholder="Enter Email Address"
                                disabled={isAtLimit || isSending}
                            />
                            <Button
                                onClick={handleAdd}
                                disabled={isAtLimit || isSending || !email.trim()}
                            >
                                Add
                            </Button>
                        </Flex>
                        {errorText}
                        {recipients.length > 0 && (
                            <Flex wrap gap={8} className="mt-3">
                                {recipients.map(r => (
                                    <Tag
                                        key={r}
                                        closable={!isSending}
                                        onClose={e => {
                                            e.preventDefault();
                                            handleRemove(r);
                                        }}
                                        className="m-0 max-w-full truncate"
                                    >
                                        {r}
                                    </Tag>
                                ))}
                            </Flex>
                        )}
                        <Typography.Text type="secondary" className="block mt-2 text-xs">
                            {recipients.length} of {MAX_RECIPIENTS} recipients
                        </Typography.Text>
                    </>
                )}
                <Flex className="mt-4" gap={8} justify="flex-end">
                    <Button onClick={handleClose} disabled={isSending}>
                        Cancel
                    </Button>
                    <Button
                        danger
                        onClick={handleSend}
                        loading={isSending}
                        disabled={!isSingleRecipient && recipients.length === 0 && !email.trim()}
                    >
                        Send Email
                    </Button>
                </Flex>
            </div>
        </Modal>
    );
};

export default ShareDocumentModal;
