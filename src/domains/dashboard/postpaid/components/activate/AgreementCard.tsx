import { Button, Checkbox, Flex, Typography } from 'antd';

import { SectionCard } from '@components/molecular/postpaidUi';

import { PostpaidOffer } from '../../types';

type AgreementCardProps = {
    offer: PostpaidOffer;
    accepted: boolean;
    onChange: (accepted: boolean) => void;
};

const AgreementCard = ({ offer, accepted, onChange }: AgreementCardProps) => (
    <SectionCard title="Agreement" gap={12}>
        <Typography.Text className="text-sm leading-[22px] text-inkMuted">
            {offer.signatory.name || 'The authorised signatory'} ({offer.signatory.designation})
            signs for {offer.company || 'your company'}.
        </Typography.Text>
        <Flex align="center" gap={12} wrap className="rounded-xl border border-lineLight px-4 py-3">
            <Typography.Text className="flex-[1_1_200px] text-sm text-ink">
                {offer.agreement.fileName}
            </Typography.Text>
            {offer.agreement.url ? (
                <Button
                    type="link"
                    size="small"
                    className="px-0"
                    href={offer.agreement.url}
                    target="_blank"
                >
                    View
                </Button>
            ) : (
                <Typography.Text className="text-sm text-inkMuted">
                    Not published yet
                </Typography.Text>
            )}
        </Flex>
        <Checkbox checked={accepted} onChange={event => onChange(event.target.checked)}>
            <Typography.Text className="text-sm leading-[22px] text-ink">
                I have read the agreement and agree to its terms.
            </Typography.Text>
        </Checkbox>
        <Typography.Text className="text-sm leading-[22px] text-inkMuted">
            Postpaid turns on as soon as you activate. We keep a record of the agreement you
            accepted, with the time and the device.
        </Typography.Text>
    </SectionCard>
);

export default AgreementCard;
