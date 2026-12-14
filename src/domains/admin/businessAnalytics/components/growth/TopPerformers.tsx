import { Col, Flex, Row } from 'antd';

import { Performer } from '../../types';
import RankList from '../common/RankList';
import SectionHeader from '../common/SectionHeader';

interface TopPerformersProps {
    partners: Performer[];
    resellers: Performer[];
}

const TopPerformers = ({ partners, resellers }: TopPerformersProps) => (
    <Flex vertical gap={12}>
        <SectionHeader index={4} title="Top performers" />
        <Row gutter={[16, 16]}>
            <Col xs={24} lg={12}>
                <RankList
                    title="Top 5 partners"
                    info="Partners ranked by GMV from the businesses they brought to Peko."
                    items={partners}
                    emptyText="No partners yet"
                />
            </Col>
            <Col xs={24} lg={12}>
                <RankList
                    title="Top 5 resellers"
                    info="Resellers ranked by GMV from the businesses they brought to Peko."
                    items={resellers}
                    emptyText="No resellers yet"
                />
            </Col>
        </Row>
    </Flex>
);

export default TopPerformers;
