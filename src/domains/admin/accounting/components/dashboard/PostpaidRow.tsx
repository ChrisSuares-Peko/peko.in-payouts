import { Col, Flex, Typography } from 'antd';

import KpiCard from './KpiCard';
import { faqHint } from '../../faq/FaqHint';
import { DashboardPostpaid } from '../../types/dashboard';
import {
    POSTPAID_ROW_NOTE,
    POSTPAID_ROW_TITLE,
    POSTPAID_UNAVAILABLE_NOTE,
    buildPostpaidKpis,
} from '../../utils/dashboardData';

type PostpaidRowProps = {
    postpaid?: DashboardPostpaid | null;
};

const PostpaidRow = ({ postpaid }: PostpaidRowProps) => {
    const kpis = buildPostpaidKpis(postpaid);

    return (
        <>
            <Col span={24}>
                <Flex vertical gap={4}>
                    <Typography.Text className="text-xl">{POSTPAID_ROW_TITLE}</Typography.Text>
                    <Typography.Text className="text-[13px] text-textBody">
                        {postpaid?.unavailable ? POSTPAID_UNAVAILABLE_NOTE : POSTPAID_ROW_NOTE}
                    </Typography.Text>
                </Flex>
            </Col>
            {kpis.map(kpi => (
                <Col key={kpi.key} xs={24} sm={12} xl={8}>
                    <KpiCard
                        title={kpi.title}
                        value={kpi.value}
                        icon={kpi.icon}
                        to={kpi.to}
                        help={faqHint('Dashboard', 'Peko Postpaid', kpi.title)}
                    />
                </Col>
            ))}
        </>
    );
};

export default PostpaidRow;
