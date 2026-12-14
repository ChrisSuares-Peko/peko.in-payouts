import { CheckCircleFilled, CheckCircleOutlined } from '@ant-design/icons';
import { Flex, Typography } from 'antd';

import whitelabel from '@src/whitelabel';

interface KybStepIndicatorProps {
    steps: { key: string; label: string }[];
    current: number;
}

const COMPLETED_COLOR = '#12B76A';
const UPCOMING_COLOR = '#98A2B3';

const KybStepIndicator = ({ steps, current }: KybStepIndicatorProps) => (
    <Flex align="center" className="border-0 border-b border-solid border-[#D7E2F0]">
        {steps.map((step, index) => {
            const active = index === current;
            return (
                <Flex
                    key={step.key}
                    align="center"
                    justify="center"
                    gap={6}
                    aria-current={active ? 'step' : undefined}
                    className="-mb-px min-w-0 flex-1 px-2 pb-[10px]"
                    style={{
                        borderBottom: `2px solid ${active ? whitelabel.colors.primary : 'transparent'}`,
                    }}
                >
                    {index < current ? (
                        <CheckCircleFilled
                            className="shrink-0 text-[13px]"
                            style={{ color: COMPLETED_COLOR }}
                        />
                    ) : (
                        <CheckCircleOutlined
                            className="shrink-0 text-[13px]"
                            style={{ color: active ? whitelabel.colors.primary : UPCOMING_COLOR }}
                        />
                    )}
                    <Typography.Text
                        className="min-w-0 whitespace-normal text-[12px] font-medium leading-[1.25] sm:leading-none"
                        style={{ color: active ? whitelabel.colors.primary : '#667085' }}
                    >
                        {step.label}
                    </Typography.Text>
                </Flex>
            );
        })}
    </Flex>
);

export default KybStepIndicator;
