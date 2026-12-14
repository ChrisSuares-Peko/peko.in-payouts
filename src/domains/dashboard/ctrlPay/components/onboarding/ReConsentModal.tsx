import { useEffect, useState } from 'react';

import { Button, Modal, Typography } from 'antd';

import { ROUNDED_MODAL_CLASSNAMES } from '@domains/dashboard/corporateCards/components/common/modalProps';

import ConsentText from './ConsentText';
import { checkConsent, recordConsent } from '../../api/onboardingApi';
import { useCtrlPayMutation } from '../../hooks/useCtrlPayMutation';
import { ConsentCheck } from '../../types/onboarding';

const { Title, Text } = Typography;

const ReConsentModal = () => {
    const [pending, setPending] = useState<ConsentCheck['consent']>(null);
    const { run, isSubmitting } = useCtrlPayMutation();

    useEffect(() => {
        let active = true;
        checkConsent()
            .then(result => {
                if (active && result.required) setPending(result.consent);
            })
            .catch(() => setPending(null));
        return () => {
            active = false;
        };
    }, []);

    const accept = async () => {
        if (!pending) return;
        const recorded = await run(
            () => recordConsent(pending.masterName),
            'Thank you. Your consent is recorded.'
        );
        if (recorded) setPending(null);
    };

    if (!pending) return null;

    return (
        <Modal
            open
            closable={false}
            maskClosable={false}
            keyboard={false}
            footer={null}
            centered
            width={560}
            classNames={ROUNDED_MODAL_CLASSNAMES}
        >
            <div className="flex flex-col gap-4">
                <div className="flex flex-col gap-1">
                    <Title level={4} className="!mb-0 !text-textHeadings">
                        Updated consent
                    </Title>
                    <Text className="text-sm text-textBody">
                        CTRLPay has updated the consent for your wallet. Please read it and accept
                        to continue.
                    </Text>
                </div>
                <ConsentText text={pending.text} />
                <Button
                    type="primary"
                    loading={isSubmitting}
                    onClick={accept}
                    className="!h-11 font-medium"
                >
                    I agree
                </Button>
            </div>
        </Modal>
    );
};

export default ReConsentModal;
