import { Button, Modal, Typography } from 'antd';

import {
    MODAL_CLOSE_ICON,
    ROUNDED_MODAL_CLASSNAMES,
} from '@domains/dashboard/corporateCards/components/common/modalProps';

const { Title, Text } = Typography;

const NEXT_STEPS = [
    'Sign in to CTRLPay, or create your CTRLPay account, with the same email as your Peko account.',
    'You come back to Peko automatically to verify your business PAN and the mobile number of the person who will operate the wallet.',
    'Upload the business KYC documents. CTRLPay reviews them, usually within a working day.',
    'Once approved, bind your phone in the CTRLPay app and start paying from the wallet.',
];

interface SignInIntroModalProps {
    open: boolean;
    loading: boolean;
    onCancel: () => void;
    onContinue: () => void;
}

const SignInIntroModal = ({ open, loading, onCancel, onContinue }: SignInIntroModalProps) => (
    <Modal
        open={open}
        onCancel={onCancel}
        footer={null}
        centered
        classNames={ROUNDED_MODAL_CLASSNAMES}
        closeIcon={MODAL_CLOSE_ICON}
    >
        <div className="flex flex-col gap-5 py-2">
            <Title level={4} className="!mb-0 pr-6 !text-textHeadings">
                You will now sign in to CTRLPay
            </Title>
            <div className="flex flex-col gap-1.5">
                <Text className="text-sm font-medium text-textHeadings">Why sign in?</Text>
                <Text className="text-sm text-textBody">
                    The wallet is issued by Mswipe and held in your own CTRLPay account, not in
                    Peko. Signing in links that account to Peko, so you can set up and manage the
                    wallet from here. You sign in on CTRLPay&apos;s secure page, and Peko never sees
                    your CTRLPay password.
                </Text>
            </div>
            <div className="flex flex-col gap-3">
                <Text className="text-sm font-medium text-textHeadings">What happens next</Text>
                <ol className="m-0 flex list-none flex-col gap-3 p-0">
                    {NEXT_STEPS.map((step, index) => (
                        <li key={step} className="flex items-start gap-3">
                            <span className="flex size-6 shrink-0 items-center justify-center rounded-full bg-bgLightPink text-xs font-medium text-textLightRed">
                                {index + 1}
                            </span>
                            <Text className="text-sm text-textBody">{step}</Text>
                        </li>
                    ))}
                </ol>
            </div>
            <div className="grid w-full grid-cols-2 gap-3">
                <Button disabled={loading} onClick={onCancel} className="font-medium">
                    Cancel
                </Button>
                <Button
                    type="primary"
                    loading={loading}
                    onClick={onContinue}
                    className="font-medium"
                >
                    Continue to CTRLPay
                </Button>
            </div>
        </div>
    </Modal>
);

export default SignInIntroModal;
