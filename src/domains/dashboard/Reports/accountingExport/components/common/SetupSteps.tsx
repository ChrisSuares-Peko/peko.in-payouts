import { CheckOutlined } from '@ant-design/icons';
import { Typography } from 'antd';

import { CARD_CLASS } from '../../utils/ui';

const { Text } = Typography;

export interface SetupStep {
    title: string;
    description: string;
}

interface SetupStepsProps {
    steps: SetupStep[];
    current: number;
}

const COLUMNS: Record<number, string> = { 3: 'sm:grid-cols-3', 4: 'sm:grid-cols-4' };

const circleClass = (state: 'done' | 'current' | 'upcoming') => {
    if (state === 'done') return 'bg-success text-white';
    if (state === 'current') return 'bg-danger text-white shadow-[0_0_0_4px_#FFF4F3]';
    return 'border border-borderSubtle bg-white text-textBody';
};

const SetupSteps = ({ steps, current }: SetupStepsProps) => (
    <ol
        aria-label="Setup progress"
        className={`m-0 grid list-none grid-cols-1 gap-4 px-6 pb-6 pt-7 ${COLUMNS[steps.length] ?? 'sm:grid-cols-3'} ${CARD_CLASS}`}
    >
        {steps.map((step, index) => {
            let state: 'done' | 'current' | 'upcoming' = 'upcoming';
            if (index < current) state = 'done';
            if (index === current) state = 'current';
            return (
                <li
                    key={step.title}
                    aria-current={state === 'current' ? 'step' : undefined}
                    className="relative flex flex-col items-center gap-2 text-center"
                >
                    {index < steps.length - 1 && (
                        <span
                            aria-hidden="true"
                            className="absolute left-[calc(50%+32px)] right-[calc(-50%+24px)] top-5 hidden h-0.5 rounded bg-borderDivider sm:block"
                        />
                    )}
                    <span
                        className={`flex h-10 w-10 items-center justify-center rounded-full text-base font-semibold ${circleClass(state)}`}
                    >
                        {state === 'done' ? <CheckOutlined /> : index + 1}
                    </span>
                    <Text
                        className={`text-[15px] ${state === 'current' ? 'font-semibold text-textHeadings' : 'font-medium text-textBody'}`}
                    >
                        {step.title}
                    </Text>
                    <Text className="max-w-[220px] text-[13px] text-textBody">
                        {step.description}
                    </Text>
                </li>
            );
        })}
    </ol>
);

export const ACCOUNTING_EXPORT_STEPS: SetupStep[] = [
    {
        title: 'Connect software',
        description: 'Sign in to your cloud accounting software and approve access.',
    },
    { title: 'Map ledgers', description: 'Match Peko categories to your chart of accounts.' },
    { title: 'Export transactions', description: 'Review entries and send them in one click.' },
];

export default SetupSteps;
