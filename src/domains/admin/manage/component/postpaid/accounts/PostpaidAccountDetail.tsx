import { useState } from 'react';

import { WalletOutlined } from '@ant-design/icons';
import { Button, Col, Flex, Result, Row, Skeleton, Tooltip } from 'antd';
import { useNavigate, useParams } from 'react-router-dom';

import { StatusTag } from '@components/molecular/statusTag';
import { useAppSelector } from '@src/hooks/store';
import { formatShortDate } from '@utils/dateFormat';

import AccountBillCard from './AccountBillCard';
import AccountDetailsCard from './AccountDetailsCard';
import AccountHistoryTabs from './AccountHistoryTabs';
// import AccountPaymentCard from './AccountPaymentCard';
import AccountUsageCard from './AccountUsageCard';
import LimitChangeModal from './LimitChangeModal';
import RepaymentRecordCard from './RepaymentRecordCard';
import {
    ACCOUNT_STATUS_META,
    FROZEN_REASON_LABELS,
    REMARKS_MAX,
    accountsListPath,
    tierLine,
} from './statusMeta';
import useAccountActions from '../../../hooks/postpaid/useAccountActions';
import usePostpaidAccount from '../../../hooks/postpaid/usePostpaidAccount';
import {
    AccountTransaction,
    PostpaidAccountDetail as AccountDetail,
} from '../../../types/postpaid/accounts';
import { corporateLabel } from '../../../utils/postpaid/corporate';
import { formatMoney } from '../../../utils/postpaid/money';
import RemarksModal from '../applications/RemarksModal';
import DetailHeader from '../common/DetailHeader';
import PendingChangeBanner from '../common/PendingChangeBanner';

const metaLine = (detail: AccountDetail) =>
    [
        `Account #${detail.id}`,
        detail.corporate?.username || `Corporate #${detail.corporateId}`,
        detail.corporate?.email,
        `Active since ${formatShortDate(detail.createdAt)}`,
    ]
        .filter(Boolean)
        .join(' · ');

const pendingSummary = (detail: AccountDetail) => {
    const payload = detail.pendingApproval?.payload;
    if (!payload) return null;
    return `${formatMoney(payload.fromLimit as string)} → ${formatMoney(payload.toLimit as string)}`;
};

const hasOverdueBill = (detail: AccountDetail) =>
    detail.bills.some(bill => bill.status === 'overdue');

export const unpauseBlocked = (detail: AccountDetail) =>
    detail.status === 'frozen' && detail.frozenReason === 'overdue' && hasOverdueBill(detail);

const overdueWarning = (detail: AccountDetail) =>
    detail.status === 'frozen' && hasOverdueBill(detail)
        ? 'This account still has an overdue bill, so the nightly overdue check pauses it again until the bill is paid.'
        : undefined;

const PostpaidAccountDetail = () => {
    const { id = '' } = useParams<{ id: string }>();
    const navigate = useNavigate();
    const sessionUsername = useAppSelector(state => state.reducer.auth.username);
    const { detail, isLoading, loadFailed, refetch } = usePostpaidAccount(id || null);
    const actions = useAccountActions({ onChanged: refetch });
    const [pausing, setPausing] = useState(false);
    const [unpausing, setUnpausing] = useState(false);
    const [changingLimit, setChangingLimit] = useState(false);
    const [waiving, setWaiving] = useState<AccountTransaction | null>(null);

    if (isLoading && !detail) return <Skeleton active paragraph={{ rows: 8 }} />;
    if (loadFailed || !detail) {
        return (
            <Result
                status="warning"
                title="This account could not be loaded"
                extra={
                    <Flex gap={8} justify="center">
                        <Button onClick={() => navigate(accountsListPath())}>
                            Back to accounts
                        </Button>
                        <Button type="primary" onClick={refetch}>
                            Try again
                        </Button>
                    </Flex>
                }
            />
        );
    }

    const status = ACCOUNT_STATUS_META[detail.status];
    const tier = tierLine(detail);
    const isMine = String(detail.pendingApproval?.requestedBy) === String(sessionUsername);

    return (
        <Flex vertical gap={16}>
            <DetailHeader
                icon={<WalletOutlined />}
                title={corporateLabel(detail.corporate, detail.corporateId)}
                backLabel="Back to accounts"
                onBack={() => navigate(accountsListPath())}
                tags={
                    <>
                        <StatusTag tone={status.tone} label={status.label} />
                        {detail.frozenReason && (
                            <StatusTag
                                tone="muted"
                                dot={false}
                                label={
                                    FROZEN_REASON_LABELS[detail.frozenReason] ?? detail.frozenReason
                                }
                            />
                        )}
                        {tier && <StatusTag tone="muted" dot={false} label={tier} />}
                    </>
                }
                meta={metaLine(detail)}
                actions={
                    <>
                        {detail.status === 'active' && (
                            <Button
                                danger
                                disabled={actions.isBusy}
                                onClick={() => setPausing(true)}
                            >
                                Pause account
                            </Button>
                        )}
                        {detail.status === 'frozen' && (
                            <Tooltip
                                title={
                                    unpauseBlocked(detail)
                                        ? 'Unpauses by itself once nothing is overdue: verify the payment or waive the fees.'
                                        : undefined
                                }
                            >
                                <Button
                                    disabled={actions.isBusy || unpauseBlocked(detail)}
                                    onClick={() => setUnpausing(true)}
                                >
                                    Unpause account
                                </Button>
                            </Tooltip>
                        )}
                        <Button
                            type="primary"
                            disabled={actions.isBusy || detail.pendingApprovalId !== null}
                            onClick={() => setChangingLimit(true)}
                        >
                            Change limit
                        </Button>
                    </>
                }
                below={
                    detail.pendingApprovalId && (
                        <PendingChangeBanner
                            kind="account"
                            approvalId={detail.pendingApprovalId}
                            summary={pendingSummary(detail)}
                            requestedBy={detail.pendingApproval?.requestedBy}
                            requestedByName={detail.pendingApproval?.requestedByName}
                            requestedAt={detail.pendingApproval?.createdAt}
                            isMine={isMine}
                        />
                    )
                }
            />
            <Row gutter={[16, 16]}>
                <Col xs={24} md={12}>
                    <AccountUsageCard detail={detail} />
                </Col>
                <Col xs={24} md={12}>
                    <AccountBillCard detail={detail} />
                </Col>
                {/* Autopay is not offered for now; the "How they pay" card comes back with it.
                <Col xs={24} md={8}>
                    <AccountPaymentCard detail={detail} />
                </Col> */}
            </Row>
            <Row gutter={[16, 16]}>
                <Col xs={24} xl={12}>
                    <AccountDetailsCard detail={detail} />
                </Col>
                <Col xs={24} xl={12}>
                    <RepaymentRecordCard detail={detail} />
                </Col>
            </Row>
            <AccountHistoryTabs detail={detail} onWaiveFee={setWaiving} />
            <RemarksModal
                open={waiving !== null}
                title="Waive this late fee"
                description="The fee is credited back to the account; when it is already on a bill, that bill is credited first."
                label="Reason"
                placeholder="Why the fee is waived"
                confirmLabel="Waive fee"
                maxLength={REMARKS_MAX}
                isBusy={actions.isBusy}
                onCancel={() => setWaiving(null)}
                onConfirm={async remarks => {
                    if (waiving && (await actions.waiveFee(id, waiving.id, remarks)))
                        setWaiving(null);
                }}
            />

            <RemarksModal
                open={pausing}
                title="Pause this account"
                description="The corporate cannot place new Postpaid holds until an admin unpauses the account. Bills stay payable."
                label="Reason"
                placeholder="Why the account is paused"
                confirmLabel="Pause account"
                maxLength={REMARKS_MAX}
                isBusy={actions.isBusy}
                onCancel={() => setPausing(false)}
                onConfirm={async remarks => {
                    if (await actions.freeze(id, remarks)) setPausing(false);
                }}
            />
            <RemarksModal
                open={unpausing}
                title="Unpause this account"
                description="Holds are allowed again."
                warning={overdueWarning(detail)}
                label="Reason"
                placeholder="Why the account is unpaused"
                confirmLabel="Unpause account"
                maxLength={REMARKS_MAX}
                isBusy={actions.isBusy}
                onCancel={() => setUnpausing(false)}
                onConfirm={async remarks => {
                    if (await actions.unfreeze(id, remarks)) setUnpausing(false);
                }}
            />
            <LimitChangeModal
                open={changingLimit}
                detail={detail}
                isBusy={actions.isBusy}
                onCancel={() => setChangingLimit(false)}
                onSubmit={payload => actions.requestLimitChange(id, payload)}
            />
        </Flex>
    );
};

export default PostpaidAccountDetail;
