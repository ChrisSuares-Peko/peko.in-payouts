import { RightOutlined } from '@ant-design/icons';
import { Button, Flex, Typography } from 'antd';

import pekoPostpaidIcon from '../../assets/pekoPostpaid.svg';
import { StatusTone } from '../../utils/applicationMeta';
import StatusTag from '../common/StatusTag';

export const SummaryIconTile = () => (
    <Flex align="center" justify="center" className="h-10 w-10 shrink-0 rounded-xl bg-bgIconCard">
        <img src={pekoPostpaidIcon} alt="" className="h-[34px] w-[34px]" />
    </Flex>
);

type SummaryHeadProps = {
    tone: StatusTone;
    label: string;
    onOpen?: () => void;
};

const SummaryHead = ({ tone, label, onOpen }: SummaryHeadProps) => (
    <Flex align="center" gap={10}>
        <SummaryIconTile />
        <Flex wrap align="center" gap={8} className="min-w-0 flex-1">
            <Typography.Text className="text-base font-semibold leading-6">
                Peko Postpaid
            </Typography.Text>
            <StatusTag tone={tone} label={label} />
        </Flex>
        {onOpen && (
            <Button
                color="primary"
                variant="link"
                onClick={onOpen}
                icon={<RightOutlined className="text-xs" />}
                iconPosition="end"
                className="h-auto gap-1 p-0 font-medium"
            >
                Open
            </Button>
        )}
    </Flex>
);

export default SummaryHead;
