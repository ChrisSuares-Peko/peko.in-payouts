import { PlusOutlined } from '@ant-design/icons';
import { Flex, Typography } from 'antd';

import ProviderCard from './ProviderCard';
import { ProviderOverview, ProviderSlug } from '../../types';
import { DASHED_CLASS } from '../../utils/ui';
import ComingSoonButton from '../common/ComingSoonButton';

const { Text, Title } = Typography;

interface ProviderGridProps {
    providers: ProviderOverview[];
    actionLoading: boolean;
    onConnect: (slug: ProviderSlug) => void;
    onSelectOrganization: (slug: ProviderSlug) => void;
    onActivate: (slug: ProviderSlug) => void;
    onDisconnect?: (slug: ProviderSlug) => void;
}

const ProviderGrid = ({
    providers,
    actionLoading,
    onConnect,
    onSelectOrganization,
    onActivate,
    onDisconnect,
}: ProviderGridProps) => (
    <section className="flex flex-col gap-4">
        <Flex wrap="wrap" align="baseline" justify="space-between" gap={8}>
            <Title level={5} className="!mb-0 !text-base !font-semibold !text-textHeadings">
                Choose your accounting software
            </Title>
            <Text className="text-sm text-textBody">
                You can connect more than one and switch anytime.
            </Text>
        </Flex>
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-4">
            {providers.map(provider => (
                <ProviderCard
                    key={provider.slug}
                    provider={provider}
                    actionLoading={actionLoading}
                    onConnect={onConnect}
                    onSelectOrganization={onSelectOrganization}
                    onActivate={onActivate}
                    onDisconnect={onDisconnect}
                />
            ))}

            <article className={`flex h-full flex-col gap-5 p-6 ${DASHED_CLASS}`}>
                <Flex align="center" gap={14}>
                    <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl border border-dashed border-borderSubtle text-lg text-textBody">
                        <PlusOutlined />
                    </span>
                    <Flex vertical gap={2}>
                        <Text className="text-base font-semibold text-textHeadings">
                            Don&apos;t see yours?
                        </Text>
                        <Text className="text-sm text-textBody">Request an integration</Text>
                    </Flex>
                </Flex>
                <Text className="min-h-[44px] text-sm text-textBody">
                    Tell us which software you use. Excel and CSV exports stay available under
                    Transactions.
                </Text>
                <div className="mt-auto">
                    <ComingSoonButton block>Request integration</ComingSoonButton>
                </div>
            </article>
        </div>
    </section>
);

export default ProviderGrid;
