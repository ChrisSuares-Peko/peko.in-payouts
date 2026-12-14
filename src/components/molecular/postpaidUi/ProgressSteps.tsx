import { CheckOutlined, CloseOutlined } from '@ant-design/icons';
import { Flex, Typography } from 'antd';

export type ProgressStep = { key: string; title: string; description?: string };

type ProgressStepsProps = {
    items: ProgressStep[];
    current: number;
    failed?: number;
};

const circleClass = (state: 'done' | 'active' | 'pending' | 'failed') => {
    if (state === 'active') return 'bg-brandColor text-white';
    if (state === 'done' || state === 'failed') return 'bg-noteDangerBg text-brandColor';
    return 'bg-lineSoft text-inkSoft';
};

const ProgressSteps = ({ items, current, failed }: ProgressStepsProps) => (
    <Flex wrap gap={16} aria-label="Progress">
        {items.map((item, index) => {
            const isLast = index === items.length - 1;
            let state: 'done' | 'active' | 'pending' | 'failed' = 'pending';
            if (failed === index) state = 'failed';
            else if (index < current) state = 'done';
            else if (index === current) state = 'active';
            const reached = state !== 'pending';
            return (
                <Flex
                    key={item.key}
                    align="start"
                    gap={8}
                    className={`min-w-0 ${isLast ? 'flex-[0_1_auto]' : 'flex-[1_1_160px]'}`}
                    aria-current={state === 'active' ? 'step' : undefined}
                >
                    <Flex
                        align="center"
                        justify="center"
                        className={`size-8 shrink-0 rounded-full text-base ${circleClass(state)}`}
                    >
                        {state === 'done' && <CheckOutlined />}
                        {state === 'failed' && <CloseOutlined />}
                        {(state === 'active' || state === 'pending') && (
                            <Typography.Text className="!text-inherit text-base">
                                {index + 1}
                            </Typography.Text>
                        )}
                    </Flex>
                    <Flex vertical className="min-w-0 flex-1">
                        <Flex align="center" gap={16}>
                            <Typography.Text
                                className={`whitespace-nowrap text-base leading-8 ${reached ? 'text-ink' : 'text-inkMuted'}`}
                            >
                                {item.title}
                            </Typography.Text>
                            {!isLast && (
                                <Flex
                                    className={`h-px min-w-4 flex-1 ${state === 'done' ? 'bg-brandColor' : 'bg-lineSoft'}`}
                                />
                            )}
                        </Flex>
                        {item.description && (
                            <Typography.Text className="text-sm leading-[22px] text-inkMuted">
                                {item.description}
                            </Typography.Text>
                        )}
                    </Flex>
                </Flex>
            );
        })}
    </Flex>
);

export default ProgressSteps;
