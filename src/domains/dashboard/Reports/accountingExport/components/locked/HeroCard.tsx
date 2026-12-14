import { CheckCircleFilled, LockOutlined, UploadOutlined } from '@ant-design/icons';
import { Button, Flex, Tag, Typography } from 'antd';
import { useNavigate } from 'react-router-dom';

import { paths } from '@src/routes/paths';
import { comparisonTableAnchorId } from '@utils/plansLandingData';

import Illustration from './Illustration';
import { LockedCopy, REPORTS_LOCKED_COPY } from '../../utils/copy';
import { CARD_CLASS } from '../../utils/ui';

export { BENEFITS } from '../../utils/copy';

const { Title, Text } = Typography;

const HeroCard = ({ copy = REPORTS_LOCKED_COPY }: { copy?: LockedCopy }) => {
    const navigate = useNavigate();
    return (
        <section className={`flex flex-wrap items-center gap-10 p-8 ${CARD_CLASS}`}>
            <Flex vertical gap={16} className="max-w-[600px] flex-[1_1_420px]">
                <Tag
                    icon={<LockOutlined />}
                    className="m-0 w-fit rounded border-warning-border bg-warning-surface text-amber-700"
                >
                    {copy.tag}
                </Tag>
                <Title level={3} className="!mb-0 !text-2xl !font-semibold !text-textHeadings">
                    {copy.title}
                </Title>
                <Text className="text-textBody">{copy.body}</Text>
                <ul className="m-0 grid list-none grid-cols-1 gap-x-6 gap-y-2 p-0 sm:grid-cols-2">
                    {copy.benefits.map(benefit => (
                        <li
                            key={benefit}
                            className="flex items-center gap-2 text-sm text-textHeadings"
                        >
                            <CheckCircleFilled className="text-success" />
                            {benefit}
                        </li>
                    ))}
                </ul>
                <Flex wrap="wrap" align="center" gap={8} className="mt-2">
                    <Button
                        type="primary"
                        danger
                        size="large"
                        icon={<UploadOutlined />}
                        onClick={() => navigate(paths.dashboard.plans)}
                    >
                        Upgrade to unlock
                    </Button>
                    <Button
                        danger
                        size="large"
                        onClick={() =>
                            navigate(paths.dashboard.plans, {
                                state: { scrollTo: comparisonTableAnchorId },
                            })
                        }
                    >
                        Compare plans
                    </Button>
                    <Button
                        type="link"
                        danger
                        size="large"
                        onClick={() => navigate(paths.dashboard.needHelp)}
                    >
                        Talk to sales
                    </Button>
                </Flex>
            </Flex>
            <Illustration />
        </section>
    );
};

export default HeroCard;
