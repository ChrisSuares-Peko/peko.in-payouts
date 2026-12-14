import { Typography } from 'antd';

import { LockedStep, REPORTS_LOCKED_COPY } from '../../utils/copy';
import { CARD_CLASS } from '../../utils/ui';

const { Text, Title } = Typography;

const HowItWorks = ({ steps = REPORTS_LOCKED_COPY.steps }: { steps?: LockedStep[] }) => (
    <section className={`flex flex-col gap-5 p-6 ${CARD_CLASS}`}>
        <Title level={5} className="!mb-0 !text-base !font-semibold !text-textHeadings">
            How it works
        </Title>
        <ol className="m-0 grid list-none grid-cols-1 gap-6 p-0 md:grid-cols-3">
            {steps.map((step, index) => (
                <li key={step.title} className="flex gap-3">
                    <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-bgLightPink text-base text-danger">
                        {index + 1}
                    </span>
                    <span className="flex flex-col gap-1">
                        <Text className="text-base leading-8 text-textHeadings">{step.title}</Text>
                        <Text className="text-sm text-textBody">{step.description}</Text>
                    </span>
                </li>
            ))}
        </ol>
    </section>
);

export default HowItWorks;
