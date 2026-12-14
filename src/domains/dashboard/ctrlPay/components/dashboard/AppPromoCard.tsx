import { Flex, Typography } from 'antd';

import { cn } from '@domains/dashboard/corporateCards/utils/cn';

import appPromoBanner from '../../assets/app-promo-banner.jpg';
import appStoreBadge from '../../assets/app-store-badge.svg';
import googlePlayBadge from '../../assets/google-play-badge.svg';
import { CTRLPAY_APP_LINKS } from '../../utils/constants';

const { Title, Text } = Typography;

const STORE_BADGES = [
    { key: 'apple', store: 'App Store', badge: appStoreBadge, href: CTRLPAY_APP_LINKS.appStore },
    {
        key: 'play',
        store: 'Google Play',
        badge: googlePlayBadge,
        href: CTRLPAY_APP_LINKS.playStore,
    },
];

const AppPromoCard = ({ className }: { className?: string }) => (
    <div
        className={cn(
            'relative aspect-[127/89] w-full overflow-hidden rounded-2xl [container-type:inline-size]',
            className
        )}
    >
        <div className="pointer-events-none absolute left-[-5.315%] top-[-5.618%] h-[105.9%] w-[111.22%]">
            <img src={appPromoBanner} alt="" className="size-full object-cover" />
            <div className="absolute inset-0 bg-gradient-to-b from-transparent from-[5.57%] to-black to-[112.27%]" />
        </div>
        <Flex
            vertical
            align="flex-end"
            className="absolute bottom-[11.187%] right-[7.117%] gap-[5.315cqw] text-right"
        >
            <Flex vertical align="flex-end" className="gap-[0.984cqw]">
                <Title
                    level={4}
                    className="!mb-0 whitespace-nowrap !text-[length:5.149cqw] !font-bold !leading-[1.223] !text-textWhite"
                >
                    Have an assistant in your pocket
                </Title>
                <Text className="whitespace-nowrap text-[length:2.516cqw] leading-[1.4635] !text-textWhite drop-shadow-md">
                    Scan, pay and load on the go. Download the CTRLPay app for
                    <br />
                    enhanced convenience and experience.
                </Text>
            </Flex>
            <Flex className="gap-[1.378cqw]">
                {STORE_BADGES.map(({ key, store, badge, href }) => (
                    <a
                        key={key}
                        href={href}
                        target="_blank"
                        rel="noopener noreferrer"
                        aria-label={`Get the CTRLPay app on ${store}`}
                        className="block rounded-md transition-opacity hover:opacity-90"
                    >
                        <img src={badge} alt="" className="block h-[7.066cqw] w-auto" />
                    </a>
                ))}
            </Flex>
        </Flex>
    </div>
);

export default AppPromoCard;
