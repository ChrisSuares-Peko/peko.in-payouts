import { Col, Flex, Row, Typography } from 'antd';

import { AccountsCounts, AccountsTotals } from '../../../types/postpaid/accounts';
import { formatMoney } from '../../../utils/postpaid/money';

const { Text } = Typography;

type AccountStatCardsProps = {
    counts: AccountsCounts | null;
    totals: AccountsTotals | null;
};

const Stat = ({ title, value, note }: { title: string; value: string; note: string }) => (
    <Flex vertical gap={4} className="h-full rounded-2xl border border-borderCard bg-white p-5">
        <Text className="text-sm text-textBody">{title}</Text>
        <Text className="text-2xl font-semibold text-textHeadings">{value}</Text>
        <Text className="text-xs text-muted">{note}</Text>
    </Flex>
);

export const usedShare = (totals: AccountsTotals | null) => {
    const limit = Number(totals?.totalLimit ?? 0);
    if (!limit) return 0;
    return Math.round((Number(totals?.used ?? 0) / limit) * 100);
};

const AccountStatCards = ({ counts, totals }: AccountStatCardsProps) => {
    const paused = counts?.frozen ?? 0;
    return (
        <Row gutter={[16, 16]}>
            <Col xs={24} md={12} xl={6}>
                <Stat
                    title="Active accounts"
                    value={String(counts?.active ?? 0)}
                    note={`${paused} more ${paused === 1 ? 'is' : 'are'} paused`}
                />
            </Col>
            <Col xs={24} md={12} xl={6}>
                <Stat
                    title="Paused"
                    value={String(paused)}
                    note={`${counts?.frozenOverdue ?? 0} overdue ${
                        counts?.frozenOverdue === 1 ? 'bill' : 'bills'
                    } · ${counts?.frozenManual ?? 0} by an admin`}
                />
            </Col>
            <Col xs={24} md={12} xl={6}>
                <Stat
                    title="Total limit"
                    value={formatMoney(totals?.totalLimit ?? 0)}
                    note={`Across ${counts?.all ?? 0} ${counts?.all === 1 ? 'account' : 'accounts'}`}
                />
            </Col>
            <Col xs={24} md={12} xl={6}>
                <Stat
                    title="Used"
                    value={formatMoney(totals?.used ?? 0)}
                    note={`${usedShare(totals)}% of all limits`}
                />
            </Col>
        </Row>
    );
};

export default AccountStatCards;
