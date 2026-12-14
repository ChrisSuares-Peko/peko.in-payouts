import { ReactNode } from 'react';

import { CheckCircleFilled, ClockCircleFilled, ExclamationCircleFilled } from '@ant-design/icons';
import { Flex, Typography } from 'antd';
import { Link } from 'react-router-dom';

import { StatusTag } from '@components/molecular/statusTag';
import { useAppSelector } from '@src/hooks/store';

import { approvalsLink, formLink, ruleEngineLink, settingsLink } from './overviewLinks';
import { changesLabel } from './overviewText';
import { OverviewPendingChange, OverviewSetup } from '../../../types/postpaid/overview';
import { formatMoney } from '../../../utils/postpaid/money';
import { adminLabel } from '../common/AdminName';

const { Text, Title } = Typography;

const CHANGE_LABELS: Record<string, string> = {
    settings: 'Settings change',
    ruleEngine: 'Rule engine publish',
    onboardingForm: 'Form publish',
    application: 'Account limit',
    limitChange: 'Limit change',
};

export const settingsSummary = (settings: OverviewSetup['settings']) =>
    settings
        ? `Due ${settings.paymentDays} days after each bill · grace ${settings.graceDays} days · approval limit ${formatMoney(settings.approvalLimit)}${
              settings.bankAccount ? '' : ' · bank account not set'
          }`
        : 'Not configured yet';

export const formSummary = (form: OverviewSetup['activeForm']) =>
    form ? `${form.name} v${form.version} is live` : 'No form is live yet';

export const engineSummary = (engine: OverviewSetup['defaultEngine']) =>
    engine
        ? `${engine.name} v${engine.version} is live${engine.hasDraft ? ', with a draft in progress' : ''}`
        : 'No default rule engine yet';

export const pendingChangeLine = (change: OverviewPendingChange, sessionUsername: string | null) =>
    `${CHANGE_LABELS[change.type] ?? 'Change'} #${change.id} from ${adminLabel(change.requestedBy, change.requestedByName, sessionUsername) ?? 'an admin'}`;

type SetupRowProps = {
    ok: boolean;
    pending?: boolean;
    title: string;
    line: string;
    to: string;
    linkLabel?: string;
};

const RowIcon = ({ ok, pending }: { ok: boolean; pending?: boolean }): ReactNode => {
    if (pending) return <ClockCircleFilled className="text-statusWarningText" aria-hidden />;
    return ok ? (
        <CheckCircleFilled className="text-statusSuccessText" aria-hidden />
    ) : (
        <ExclamationCircleFilled className="text-statusWarningText" aria-hidden />
    );
};

const SetupRow = ({ ok, pending, title, line, to, linkLabel = 'Open' }: SetupRowProps) => (
    <Flex align="start" gap={10} className="border-b border-borderDivider py-2.5 last:border-b-0">
        <Flex align="center" className="pt-0.5 text-base">
            <RowIcon ok={ok} pending={pending} />
        </Flex>
        <Flex vertical gap={0} className="min-w-0 flex-1">
            <Text className="text-sm font-medium text-textHeadings">{title}</Text>
            <Text className="text-xs text-muted">{line}</Text>
        </Flex>
        <Link to={to} className="shrink-0 text-sm font-medium text-brandColor">
            {linkLabel}
        </Link>
    </Flex>
);

type SetupCardProps = {
    setup: OverviewSetup;
};

const SetupCard = ({ setup }: SetupCardProps) => {
    const sessionUsername = useAppSelector(state => state.reducer.auth?.username || null);
    const ready = Boolean(setup.settings && setup.activeForm && setup.defaultEngine);
    const changes = setup.pendingChanges;

    return (
        <Flex
            vertical
            gap={8}
            component="section"
            aria-label="Setup"
            className="rounded-2xl border border-borderCard bg-white p-5"
        >
            <Flex justify="space-between" align="center" gap={12}>
                <Title level={5} className="!mb-0 !text-base !font-semibold !text-textHeadings">
                    Setup
                </Title>
                <StatusTag
                    tone={ready ? 'success' : 'warning'}
                    label={ready ? 'Ready' : 'Not ready'}
                />
            </Flex>
            <Flex vertical>
                <SetupRow
                    ok={Boolean(setup.settings)}
                    title="Settings"
                    line={settingsSummary(setup.settings)}
                    to={settingsLink()}
                />
                <SetupRow
                    ok={Boolean(setup.activeForm)}
                    title="Application form"
                    line={formSummary(setup.activeForm)}
                    to={formLink(setup.activeForm?.id)}
                />
                <SetupRow
                    ok={Boolean(setup.defaultEngine)}
                    title="Default rule engine"
                    line={engineSummary(setup.defaultEngine)}
                    to={ruleEngineLink(setup.defaultEngine?.id)}
                />
                {changes.length > 0 && (
                    <SetupRow
                        ok
                        pending
                        title={changesLabel(changes.length)}
                        line={changes
                            .map(change => pendingChangeLine(change, sessionUsername))
                            .join(' · ')}
                        to={approvalsLink(
                            String(changes[0].requestedBy) === String(sessionUsername)
                                ? 'mine'
                                : 'waitingForMe',
                            changes[0].id
                        )}
                        linkLabel="Review"
                    />
                )}
            </Flex>
            {!ready && (
                <Text className="text-xs text-muted">
                    Corporates can apply only while settings, a live form and a default rule engine
                    all exist.
                </Text>
            )}
        </Flex>
    );
};

export default SetupCard;
