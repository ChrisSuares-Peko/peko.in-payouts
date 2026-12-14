import { useState } from 'react';

import { CheckOutlined } from '@ant-design/icons';
import { Flex, Tag, Typography } from 'antd';

import { UserPayload } from '@customtypes/general';

import ExportHistoryTable from './ExportHistoryTable';
import HelpStrip from './HelpStrip';
import ProviderGrid from './ProviderGrid';
import { useExportHistory } from '../../hooks/useExportHistory';
import { ExportScope, OverviewResponse, ProviderOrganization, ProviderSlug } from '../../types';
import { ConnectCopy, REPORTS_CONNECT_COPY } from '../../utils/copy';
import { dateOnly } from '../../utils/format';
import { providerMeta } from '../../utils/providers';
import { CARD_CLASS } from '../../utils/ui';
import OrgPicker from '../common/OrgPicker';
import SetupSteps from '../common/SetupSteps';
import UsageMeter from '../common/UsageMeter';

const { Text, Title } = Typography;

export interface OrgPickerState {
    slug: ProviderSlug;
    organizations: ProviderOrganization[];
    isLoading: boolean;
}

interface ConnectStateProps {
    payload: UserPayload;
    overview: OverviewResponse;
    actionLoading: boolean;
    scope?: ExportScope;
    copy?: ConnectCopy;

    orgPicker?: OrgPickerState | null;
    onConfirmOrganization?: (organizationId: string) => void;
    onCancelOrganization?: () => void;
    onConnect: (slug: ProviderSlug) => void;
    onSelectOrganization: (slug: ProviderSlug) => void;
    onActivate: (slug: ProviderSlug) => void;
    onDisconnect?: (slug: ProviderSlug) => void;
}

const ConnectState = ({
    payload,
    overview,
    actionLoading,
    scope = 'reports',
    copy = REPORTS_CONNECT_COPY,
    orgPicker = null,

    onConfirmOrganization,
    onCancelOrganization,
    onConnect,
    onSelectOrganization,
    onActivate,
    onDisconnect,
}: ConnectStateProps) => {
    const [historyPage, setHistoryPage] = useState(1);
    const history = useExportHistory({ payload, enabled: true, page: historyPage, scope });

    const renewsOn = overview.plan.renewsOn ? dateOnly(overview.plan.renewsOn) : null;

    return (
        <Flex vertical gap={24} className="mt-2">
            <Flex wrap="wrap" align="center" justify="space-between" gap={12}>
                <Flex vertical gap={4}>
                    <Flex wrap="wrap" align="center" gap={12}>
                        <Title
                            level={5}
                            className="!mb-0 !text-base !font-semibold !text-textHeadings"
                        >
                            {copy.title}
                        </Title>

                        <span className="inline-flex items-center gap-2 text-textHeadings">
                            <span
                                aria-hidden="true"
                                className="h-1.5 w-1.5 rounded-full bg-gray-300"
                            />
                            Not connected
                        </span>
                    </Flex>
                    <Text className="text-textBody">{copy.subtitle}</Text>

                    <UsageMeter access={overview.access} className="mt-2" />
                </Flex>
                {Boolean(overview.plan?.name) && (
                    <Tag
                        icon={<CheckOutlined />}
                        className="m-0 rounded border-success-border bg-success-surface text-green-700"
                    >
                        Subscription active{renewsOn ? ` · renews ${renewsOn}` : ''}
                    </Tag>
                )}
            </Flex>

            <SetupSteps steps={copy.steps} current={orgPicker ? 1 : 0} />

            {orgPicker && (
                <section className={`flex flex-col gap-4 p-6 ${CARD_CLASS}`}>
                    <Title level={5} className="!mb-0 !text-base !font-semibold !text-textHeadings">
                        Choose your {providerMeta(orgPicker.slug).name} organisation
                    </Title>
                    <OrgPicker
                        providerName={providerMeta(orgPicker.slug).name}
                        organizations={orgPicker.organizations}
                        isLoading={orgPicker.isLoading}
                        confirming={actionLoading}
                        onConfirm={organizationId => onConfirmOrganization?.(organizationId)}
                        onCancel={() => onCancelOrganization?.()}
                        onReconnect={() => onConnect(orgPicker.slug)}
                        onDisconnect={onDisconnect ? () => onDisconnect(orgPicker.slug) : undefined}
                    />
                </section>
            )}

            <ProviderGrid
                providers={overview.providers}
                actionLoading={actionLoading}
                onConnect={onConnect}
                onSelectOrganization={onSelectOrganization}
                onActivate={onActivate}
                onDisconnect={onDisconnect}
            />

            <ExportHistoryTable
                rows={history.rows}
                count={history.count}
                page={historyPage}
                isLoading={history.isLoading}
                onPageChange={setHistoryPage}
                emptyText={copy.historyEmptyText}
            />

            <HelpStrip guide={copy.guide} />
        </Flex>
    );
};

export default ConnectState;
