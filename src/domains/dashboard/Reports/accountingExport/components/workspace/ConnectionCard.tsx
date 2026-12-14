import {
    CalendarOutlined,
    ExportOutlined,
    FullscreenExitOutlined,
    FullscreenOutlined,
    QuestionCircleOutlined,
    SwapOutlined,
    SyncOutlined,
} from '@ant-design/icons';
import { Alert, Button, Flex, Spin, Tooltip, Typography } from 'antd';

import { AccessInfo, ProviderOverview } from '../../types';
import { fromNow } from '../../utils/format';
import { CARD_CLASS } from '../../utils/ui';
import ComingSoonButton from '../common/ComingSoonButton';
import ProviderAvatar from '../common/ProviderAvatar';
import StatusPill from '../common/StatusPill';
import UsageMeter from '../common/UsageMeter';

const { Text } = Typography;

interface ConnectionCardProps {
    provider: ProviderOverview;
    switching: boolean;
    rateLimited: boolean;
    syncing: boolean;
    exporting: boolean;
    isFull: boolean;
    selectedCount: number;
    exportDisabledReason: string | null;
    access?: AccessInfo;
    onManage: () => void;
    onGuide?: () => void;
    onSync: () => void;
    onToggleFull: () => void;
    onExport: () => void;
}

const ConnectionCard = ({
    provider,
    switching,
    rateLimited,
    syncing,
    exporting,
    isFull,
    selectedCount,
    exportDisabledReason,
    access,
    onManage,
    onGuide,
    onSync,
    onToggleFull,
    onExport,
}: ConnectionCardProps) => {
    const { integration } = provider;
    const exportButton = (
        <Button
            type="primary"
            danger
            icon={<ExportOutlined />}

            disabled={Boolean(exportDisabledReason) || switching}
            loading={exporting}
            onClick={onExport}
        >
            Export selected ({selectedCount})
        </Button>
    );

    return (
        <section className={`flex flex-col gap-4 px-6 py-4 ${CARD_CLASS}`}>
            <Flex wrap="wrap" align="center" gap={16}>
                <ProviderAvatar slug={provider.slug} size={56} />
                <Flex vertical className="min-w-0 flex-[1_1_260px]">
                    <Flex align="center" gap={8} wrap="wrap">
                        <Text className="text-base font-semibold text-textHeadings">
                            {provider.name}
                        </Text>
                        {switching ? (
                            <StatusPill tone="info" label="Switching…" />
                        ) : (
                            <StatusPill tone="success" label="Connected" />
                        )}
                        {switching && <Spin size="small" />}
                    </Flex>
                    <Text className="text-textBody">
                        {integration?.organizationName ?? 'Organisation'} · Chart of accounts synced{' '}
                        {fromNow(integration?.chartSyncedAt)}
                    </Text>
                    {access && <UsageMeter access={access} className="mt-1" />}
                </Flex>
                <Flex wrap="wrap" align="center" gap={8}>
                    {onGuide && (
                        <Button type="text" icon={<QuestionCircleOutlined />} onClick={onGuide}>
                            Guide
                        </Button>
                    )}
                    <Button
                        icon={<SwapOutlined />}

                        onClick={onManage}
                        disabled={switching}
                    >
                        Switch / manage
                    </Button>
                    <Button
                        icon={<SyncOutlined spin={syncing} />}

                        onClick={onSync}
                        loading={syncing}
                        disabled={switching}
                    >
                        Sync chart
                    </Button>
                    <ComingSoonButton icon={<CalendarOutlined />}>Schedule</ComingSoonButton>
                    <Button
                        icon={isFull ? <FullscreenExitOutlined /> : <FullscreenOutlined />}

                        aria-pressed={isFull}
                        onClick={onToggleFull}
                    >
                        {isFull ? 'Exit full screen' : 'Full screen'}
                    </Button>
                    {exportDisabledReason ? (
                        <Tooltip title={exportDisabledReason}>
                            <span>{exportButton}</span>
                        </Tooltip>
                    ) : (
                        exportButton
                    )}
                </Flex>
            </Flex>
            {rateLimited && (
                <Alert
                    type="warning"
                    showIcon

                    message="Zoho Books API limit reached for this organisation"
                    description="Zoho resets its daily limit automatically. Syncing and exports resume once the limit clears; nothing already posted is lost."
                />
            )}
            {integration?.lastErrorCode === 'AUTH' && (
                <Alert
                    type="error"
                    showIcon

                    message="Zoho Books rejected the connection"
                    description="Open Switch / manage and reconnect Zoho Books to continue exporting."
                />
            )}
        </section>
    );
};

export default ConnectionCard;
