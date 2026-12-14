import { CheckCircleFilled } from '@ant-design/icons';
import { Flex, Progress, Skeleton, Spin, Typography } from 'antd';

import whitelabel from '@src/whitelabel';

import { ProviderSlug } from '../../types';
import { providerMeta } from '../../utils/providers';
import { CARD_CLASS } from '../../utils/ui';
import ProviderAvatar from '../common/ProviderAvatar';

const { Text } = Typography;

interface SwitchingPanelProps {
    from: ProviderSlug | null;
    to: ProviderSlug;
    stage: number;
}

const SwitchingPanel = ({ from, to, stage }: SwitchingPanelProps) => {
    const { name } = providerMeta(to);
    const steps = [
        `Connecting to ${name}`,
        'Syncing chart of accounts, vendors & taxes',
        'Loading ledger mappings & export history',
    ];
    const percent = Math.min(100, Math.round(((stage + 0.6) / steps.length) * 100));

    return (
        <Flex vertical gap={24}>
            <section
                aria-live="polite"
                aria-busy="true"
                className={`flex flex-col items-center gap-6 px-6 py-10 text-center ${CARD_CLASS}`}
            >
                <Flex align="center" gap={16} aria-hidden="true">
                    {from && <ProviderAvatar slug={from} size={48} muted />}
                    <Spin />
                    <ProviderAvatar slug={to} size={48} />
                </Flex>
                <Flex vertical gap={4}>
                    <Text className="text-base font-semibold text-textHeadings">
                        Switching to {name}
                    </Text>
                    <Text className="text-textBody">
                        This takes a few seconds. You can keep this tab open.
                    </Text>
                </Flex>
                <Flex vertical gap={16} className="w-full max-w-[420px]">
                    <Progress percent={percent} showInfo={false} strokeColor={whitelabel.colors.primary} />
                    <ol className="m-0 flex list-none flex-col gap-2.5 p-0 text-left">
                        {steps.map((label, index) => {
                            let marker = (
                                <span
                                    aria-hidden="true"
                                    className="h-4 w-4 rounded-full border border-borderSubtle"
                                />
                            );
                            if (index < stage)
                                marker = <CheckCircleFilled className="text-success" />;
                            if (index === stage) marker = <Spin size="small" />;
                            return (
                                <li key={label} className="flex items-center gap-2.5">
                                    {marker}
                                    <Text
                                        className={
                                            index > stage
                                                ? 'text-textGreyLight'
                                                : 'text-textHeadings'
                                        }
                                    >
                                        {label}
                                    </Text>
                                </li>
                            );
                        })}
                    </ol>
                </Flex>
            </section>
            <section className={`overflow-hidden ${CARD_CLASS}`} aria-hidden="true">
                <Skeleton active paragraph={{ rows: 6 }} className="p-6" />
            </section>
        </Flex>
    );
};

export default SwitchingPanel;
