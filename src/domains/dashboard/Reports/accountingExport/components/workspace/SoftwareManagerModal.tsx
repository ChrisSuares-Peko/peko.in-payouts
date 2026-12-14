import { useState } from 'react';

import { InfoCircleFilled } from '@ant-design/icons';
import { Button, Flex, Modal, Typography } from 'antd';

import ConfirmationModal from '@components/molecular/modals/ConfirmationModal';

import { ProviderOverview, ProviderSlug } from '../../types';
import { fromNow } from '../../utils/format';
import { providerMeta } from '../../utils/providers';
import { MODAL_CLASS, TILE_CLASS } from '../../utils/ui';
import ComingSoonButton from '../common/ComingSoonButton';
import ProviderAvatar from '../common/ProviderAvatar';
import StatusPill, { PillTone } from '../common/StatusPill';

const { Text, Title } = Typography;

interface SoftwareManagerModalProps {
    open: boolean;
    providers: ProviderOverview[];
    active: ProviderSlug | null;
    actionLoading: boolean;
    onClose: () => void;
    onSwitch: (slug: ProviderSlug) => void;
    onConnect: (slug: ProviderSlug) => void;
    onSelectOrganization: (slug: ProviderSlug) => void;
    onDisconnect: (slug: ProviderSlug) => Promise<boolean>;
}

const SoftwareManagerModal = ({
    open,
    providers,
    active,
    actionLoading,
    onClose,
    onSwitch,
    onConnect,
    onSelectOrganization,
    onDisconnect,
}: SoftwareManagerModalProps) => {
    const [disconnecting, setDisconnecting] = useState<ProviderSlug | null>(null);

    const isExporting = (provider: ProviderOverview) =>
        provider.slug === active && provider.integration?.status === 'CONNECTED';

    const subtitle = (provider: ProviderOverview) => {
        const { integration } = provider;
        if (integration?.status === 'CONNECTED') {
            return `${integration.organizationName ?? 'Organisation'} · synced ${fromNow(integration.chartSyncedAt)}`;
        }
        if (integration?.status === 'PENDING_ORG_SELECTION')
            return 'Pick the organisation to export to';
        if (integration?.status === 'ERROR') return 'Reconnect required';
        return providerMeta(provider.slug).signIn;
    };

    const status = (provider: ProviderOverview): { label: string; tone: PillTone } | null => {
        const state = provider.integration?.status;
        if (provider.availability !== 'AVAILABLE') return { label: 'Coming soon', tone: 'neutral' };
        if (isExporting(provider)) return { label: 'Exporting now', tone: 'success' };
        if (state === 'CONNECTED') return { label: 'Connected', tone: 'info' };
        if (state === 'PENDING_ORG_SELECTION')
            return { label: 'Choose organisation', tone: 'warning' };
        if (state === 'ERROR') return { label: 'Reconnect required', tone: 'danger' };
        return null;
    };

    const actions = (provider: ProviderOverview) => {
        const state = provider.integration?.status;
        if (provider.availability !== 'AVAILABLE')
            return <ComingSoonButton>Notify me</ComingSoonButton>;
        const disconnect = (
            <Button
                type="link"
                danger
                className="px-1"
                onClick={() => setDisconnecting(provider.slug)}
            >
                Disconnect
            </Button>
        );
        if (isExporting(provider)) return disconnect;
        if (state === 'CONNECTED') {
            return (
                <>
                    {disconnect}
                    <Button
                        type="primary"
                        danger
                        loading={actionLoading}
                        onClick={() => onSwitch(provider.slug)}
                    >
                        Switch to
                    </Button>
                </>
            );
        }
        if (state === 'PENDING_ORG_SELECTION') {
            return (
                <>
                    {disconnect}
                    <Button
                        type="primary"
                        danger
                        onClick={() => onSelectOrganization(provider.slug)}
                    >
                        Select organisation
                    </Button>
                </>
            );
        }
        return (
            <Button loading={actionLoading} onClick={() => onConnect(provider.slug)}>
                {state === 'ERROR' ? 'Reconnect' : 'Connect'}
            </Button>
        );
    };

    const disconnectingProvider = providers.find(provider => provider.slug === disconnecting);

    return (
        <>
            <Modal
                open={open}
                width={640}
                centered
                className={MODAL_CLASS}
                onCancel={onClose}
                footer={
                    <Flex justify="end">
                        <Button onClick={onClose}>Done</Button>
                    </Flex>
                }
                title={
                    <Flex vertical gap={2}>
                        <Title
                            level={5}
                            className="!mb-0 !text-lg !font-semibold !text-textHeadings"
                        >
                            Accounting software
                        </Title>
                        <Text className="text-sm font-normal text-textBody">
                            Switch the software you export to, or connect a new one.
                        </Text>
                    </Flex>
                }
            >
                <Flex vertical gap={12} className="pt-2">
                    {providers.map(provider => {
                        const pill = status(provider);
                        const exporting = isExporting(provider);
                        const available = provider.availability === 'AVAILABLE';
                        return (
                            <Flex
                                key={provider.slug}
                                wrap="wrap"
                                align="center"
                                gap={16}
                                className={`rounded-2xl px-4 py-3 ${
                                    exporting ? TILE_CLASS : 'bg-surfaceGray'
                                } ${available ? '' : 'opacity-80'}`}
                            >
                                <ProviderAvatar slug={provider.slug} size={48} muted={!available} />
                                <Flex vertical gap={2} className="min-w-0 flex-[1_1_220px]">
                                    <Flex wrap="wrap" align="center" gap={8}>
                                        <Text className="text-base font-semibold text-textHeadings">
                                            {provider.name}
                                        </Text>
                                        {pill && (
                                            <StatusPill
                                                size="sm"
                                                tone={pill.tone}
                                                label={pill.label}
                                            />
                                        )}
                                    </Flex>
                                    <Text className="text-sm text-textBody">
                                        {subtitle(provider)}
                                    </Text>
                                </Flex>
                                <Flex wrap="wrap" align="center" justify="end" gap={8}>
                                    {actions(provider)}
                                </Flex>
                            </Flex>
                        );
                    })}
                </Flex>
                <Flex gap={10} align="start" className="mt-4 rounded-2xl bg-blue-50 px-4 py-3">
                    <InfoCircleFilled className="mt-1 text-blue-500" />
                    <Text className="text-sm text-textHeadings">
                        Ledger mappings, rules and export history are kept per organisation of each
                        software. Switching never changes anything already exported.
                    </Text>
                </Flex>
            </Modal>
            <ConfirmationModal
                isOpen={Boolean(disconnecting)}
                title={`Disconnect ${disconnectingProvider?.name ?? 'this software'}?`}
                description="New transactions can no longer be exported to it. Entries already posted stay in your accounting software."
                isLoading={actionLoading}
                handleCancel={() => setDisconnecting(null)}
                handleSubmit={async () => {
                    if (!disconnecting) return;
                    await onDisconnect(disconnecting);
                    setDisconnecting(null);
                }}
            />
        </>
    );
};

export default SoftwareManagerModal;
