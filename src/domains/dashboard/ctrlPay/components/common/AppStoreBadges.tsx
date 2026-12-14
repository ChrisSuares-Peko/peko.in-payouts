import { AndroidFilled, AppleFilled } from '@ant-design/icons';
import { Typography } from 'antd';

import { CTRLPAY_APP_LINKS } from '../../utils/constants';

const { Text } = Typography;

const BADGES = [
    {
        key: 'play',
        icon: AndroidFilled,
        caption: 'Get it on',
        store: 'Google Play',
        href: CTRLPAY_APP_LINKS.playStore,
    },
    {
        key: 'apple',
        icon: AppleFilled,
        caption: 'Download on the',
        store: 'App Store',
        href: CTRLPAY_APP_LINKS.appStore,
    },
];

const AppStoreBadges = () => (
    <div className="flex flex-wrap items-center gap-3">
        {BADGES.map(({ key, icon: Icon, caption, store, href }) => (
            <a
                key={key}
                href={href}
                target="_blank"
                rel="noopener noreferrer"
                aria-label={`Get the CTRLPay app on ${store}`}
                className="flex h-11 items-center gap-2.5 rounded-lg bg-textHeadings px-3.5 text-textWhite no-underline transition-opacity hover:text-textWhite hover:opacity-90"
            >
                <Icon className="text-2xl leading-none" aria-hidden />
                <div className="flex flex-col text-left leading-none">
                    <Text className="text-[10px] uppercase tracking-wide text-white/80">
                        {caption}
                    </Text>
                    <Text className="text-sm font-semibold text-textWhite">{store}</Text>
                </div>
            </a>
        ))}
    </div>
);

export default AppStoreBadges;
