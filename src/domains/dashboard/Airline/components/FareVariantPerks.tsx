import { ReactNode } from 'react';

import { CheckCircleFilled, InfoCircleOutlined, MinusCircleFilled } from '@ant-design/icons';
import { Flex, Skeleton, Typography } from 'antd';

import { FareVariantDetails } from '../types/fareV11';
import { Flight } from '../types/Flight';

type Props = {
    flight: Flight;
    details?: FareVariantDetails;
    isLoading: boolean;
};

const Perk = ({ icon, muted, children }: { icon: ReactNode; muted?: boolean; children: ReactNode }) => (
    <Typography.Text
        className={`text-[12px] block ${muted ? 'text-gray-400' : 'text-gray-600'}`}
        style={{ paddingLeft: 20, textIndent: -20 }}
    >
        {icon}
        {children}
    </Typography.Text>
);

const included = <CheckCircleFilled className="text-green-500 me-[7px]" style={{ fontSize: 13 }} />;

const FareVariantPerks = ({ flight, details, isLoading }: Props) => {
    const cabinBaggage = flight.journey?.[0]?.[0]?.CabinBaggage || '';
    const checkedBaggage = flight.baggageAllowance
        ? String(flight.baggageAllowance).trim().replace(/\s+/g, ' ').replace(/\s+$/, '')
        : '';

    return (
        <Flex vertical gap={7} className="flex-1">
            {cabinBaggage && <Perk icon={included}>{cabinBaggage} cabin baggage</Perk>}
            {checkedBaggage && <Perk icon={included}>{checkedBaggage} checked baggage</Perk>}
            {isLoading && !details ? (
                <Skeleton active title={false} paragraph={{ rows: 2, width: ['90%', '70%'] }} />
            ) : (
                (details?.inclusions || []).map((inclusion, i) => (
                    <Perk
                        key={i}
                        muted={inclusion.isChargeable}
                        icon={
                            inclusion.isChargeable ? (
                                <MinusCircleFilled className="text-gray-300 me-[7px]" style={{ fontSize: 13 }} />
                            ) : (
                                included
                            )
                        }
                    >
                        {inclusion.label}
                        {inclusion.detail ? `: ${inclusion.detail}` : ''}
                    </Perk>
                ))
            )}
            {flight.isRefundable && <Perk icon={included}>Refundable</Perk>}
            {details?.cancelFee && <Perk icon={included}>Cancel from {details.cancelFee}</Perk>}
            {flight.isGSTMandatory && (
                <Perk muted icon={<InfoCircleOutlined className="text-gray-400 me-[7px]" style={{ fontSize: 13 }} />}>
                    GST details required
                </Perk>
            )}
        </Flex>
    );
};

export default FareVariantPerks;
