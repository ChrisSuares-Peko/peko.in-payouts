import { CheckOutlined, CloseOutlined } from '@ant-design/icons';
import { Button, Flex, Tooltip, Typography } from 'antd';

import SummaryActions from './SummaryActions';
import { ServiceChips } from './SummaryPieces';
import pekoPostpaidIcon from '../../assets/pekoPostpaid.svg';
import { PostpaidSummaryPromo } from '../../types';
import { promoMethodsText } from '../../utils/summaryMeta';

const HIDE_LABEL = 'Hide for 30 days';

type PromoContentProps = {
    promo: PostpaidSummaryPromo;
    variant: 'card' | 'popover';
    onApply: () => void;
    onHide?: () => void;
};

const Point = ({ children }: { children: string }) => (
    <Flex align="center" gap={10}>
        <Flex
            align="center"
            justify="center"
            className="h-5 w-5 shrink-0 rounded-full bg-brandBorder"
        >
            <CheckOutlined className="text-xs text-brandColor" />
        </Flex>
        <Typography.Text>{children}</Typography.Text>
    </Flex>
);

const PromoContent = ({ promo, variant, onApply, onHide }: PromoContentProps) => {
    const card = variant === 'card';
    const art = card ? 'h-28 w-28' : 'h-[88px] w-[88px]';
    return (
        <>
            {card && (
                <Flex align="center" gap={8}>
                    <Typography.Text className="rounded-full bg-brandColor px-2 text-xs font-medium leading-[22px] text-white">
                        New
                    </Typography.Text>
                    <Typography.Text className="text-[13px] font-medium leading-5 text-brandColor">
                        Peko Postpaid
                    </Typography.Text>
                    {onHide && (
                        <Tooltip title={HIDE_LABEL}>
                            <Button
                                type="text"
                                aria-label={HIDE_LABEL}
                                icon={<CloseOutlined className="text-base text-inkSoft" />}
                                onClick={onHide}
                                className="ml-auto"
                                style={{ width: 32, height: 32 }}
                            />
                        </Tooltip>
                    )}
                </Flex>
            )}
            <Flex align="center" gap={12}>
                <Flex vertical gap={6} className="min-w-0 flex-1">
                    <Typography.Text
                        className={`font-semibold ${card ? 'text-xl leading-7' : 'text-lg leading-[26px]'}`}
                    >
                        Buy now, pay once{' '}a{' '}month
                    </Typography.Text>
                    <Typography.Text className="text-inkSoft">
                        A monthly credit limit for your business purchases on Peko.
                    </Typography.Text>
                </Flex>
                <img src={pekoPostpaidIcon} alt="" className={`shrink-0 ${art}`} />
            </Flex>
            <Flex vertical gap={10}>
                <Point>Pay at checkout without topping up your wallet</Point>
                <Point>One bill a month, on the date you activate</Point>
                <Point>{`${promo.paymentDays} days to pay, ${promoMethodsText(promo.paymentMethods)}`}</Point>
            </Flex>
            <ServiceChips services={promo.eligibleServices} />
            <Flex vertical gap={10}>
                <SummaryActions
                    main={{
                        label: 'Apply for Postpaid',
                        kind: 'primary',
                        large: true,
                        onClick: onApply,
                    }}
                />
                <Typography.Text className="text-center text-xs leading-5 text-muted">
                    Keep your company documents ready before you start.
                </Typography.Text>
            </Flex>
        </>
    );
};

export default PromoContent;
