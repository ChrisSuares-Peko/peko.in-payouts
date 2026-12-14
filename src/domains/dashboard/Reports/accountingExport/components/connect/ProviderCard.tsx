import { Button, Flex, Typography } from 'antd';

import { ProviderOverview, ProviderSlug } from '../../types';
import { providerMeta } from '../../utils/providers';
import { CARD_CLASS } from '../../utils/ui';
import ComingSoonButton from '../common/ComingSoonButton';
import ProviderAvatar from '../common/ProviderAvatar';
import StatusPill, { PillTone } from '../common/StatusPill';

const { Text } = Typography;

interface ProviderCardProps {
    provider: ProviderOverview;
    actionLoading: boolean;
    onConnect: (slug: ProviderSlug) => void;
    onSelectOrganization: (slug: ProviderSlug) => void;
    onActivate: (slug: ProviderSlug) => void;
    onDisconnect?: (slug: ProviderSlug) => void;
}

const DISCONNECTABLE = new Set(['PENDING_ORG_SELECTION', 'ERROR']);

const actionFor = (provider: ProviderOverview) => {
    const status = provider.integration?.status;
    if (status === 'PENDING_ORG_SELECTION')
        return { label: 'Select organisation', kind: 'select' as const };
    if (status === 'ERROR') return { label: 'Reconnect', kind: 'connect' as const };
    if (status === 'CONNECTED') return { label: `Use ${provider.name}`, kind: 'activate' as const };
    return { label: 'Connect', kind: 'connect' as const };
};

const pillFor = (provider: ProviderOverview): { label: string; tone: PillTone } | null => {
    const status = provider.integration?.status;
    if (provider.availability !== 'AVAILABLE') return { label: 'Coming soon', tone: 'neutral' };
    if (status === 'CONNECTED') return { label: 'Connected', tone: 'info' };
    if (status === 'PENDING_ORG_SELECTION')
        return { label: 'Choose organisation', tone: 'warning' };
    if (status === 'ERROR') return { label: 'Reconnect required', tone: 'danger' };
    if (providerMeta(provider.slug).popular) return { label: 'Popular', tone: 'brand' };
    return null;
};

const ProviderCard = ({
    provider,
    actionLoading,
    onConnect,
    onSelectOrganization,
    onActivate,
    onDisconnect,
}: ProviderCardProps) => {
    const meta = providerMeta(provider.slug);
    const action = actionFor(provider);
    const pill = pillFor(provider);
    const available = provider.availability === 'AVAILABLE';
    const disconnectable =
        available &&
        Boolean(onDisconnect) &&
        DISCONNECTABLE.has(provider.integration?.status ?? '');

    const handlers = {
        connect: () => onConnect(provider.slug),
        select: () => onSelectOrganization(provider.slug),
        activate: () => onActivate(provider.slug),
    };
    return (
        <article
            className={`flex h-full flex-col gap-5 p-6 transition-shadow hover:shadow-md ${CARD_CLASS} ${
                available ? '' : 'opacity-80'
            }`}
        >
            <Flex align="center" gap={14}>
                <ProviderAvatar slug={provider.slug} size={48} muted={!available} />
                <Flex vertical gap={2} className="min-w-0">
                    <Flex wrap="wrap" align="center" gap={8}>
                        <Text className="text-base font-semibold text-textHeadings">
                            {provider.name}
                        </Text>
                        {pill && <StatusPill size="sm" tone={pill.tone} label={pill.label} />}
                    </Flex>
                    <Text className="text-sm text-textBody">{meta.signIn}</Text>
                </Flex>
            </Flex>
            <Text className="min-h-[44px] text-sm text-textBody">{meta.blurb}</Text>
            <div className="mt-auto flex flex-col gap-1">
                {available ? (
                    <>
                        <Button
                            type="primary"
                            danger
                            block
                            loading={actionLoading}
                            onClick={handlers[action.kind]}
                        >
                            {action.label}
                        </Button>
                        {disconnectable && (
                            <Button
                                type="link"
                                danger
                                size="small"
                                disabled={actionLoading}
                                onClick={() => onDisconnect?.(provider.slug)}
                            >
                                Disconnect
                            </Button>
                        )}
                    </>
                ) : (
                    <ComingSoonButton block>Notify me</ComingSoonButton>
                )}
            </div>
        </article>
    );
};

export default ProviderCard;
