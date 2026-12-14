import React from 'react';

import { Divider, Flex, Typography } from 'antd';

import { formatCurrency } from '../../utils/helperFunctions';

interface SummaryRowProps {
    label: string;
    amount?: string;
    currency?: string;
    children?: React.ReactNode;
    // Shown under the row, above its divider (e.g. a toggle or a short note).
    extra?: React.ReactNode;
}

const SummaryRow = ({ label, amount, currency, children, extra }: SummaryRowProps) => (
    <>
        <Flex
            justify="space-between"
            align="center"
            gap={12}
            className="min-h-[60px] w-full flex-wrap sm:flex-nowrap px-3 py-[14px] sm:px-[18px]"
        >
            <Typography.Text className="font-normal text-sm sm:text-base text-[#1e293b]">
                {label}
            </Typography.Text>
            {amount && (
                <Typography.Text className="font-normal text-sm sm:text-base text-[#1e293b] text-right">
                    {formatCurrency(Number(amount) || 0, currency)}
                </Typography.Text>
            )}
            {children}
        </Flex>
        {extra && <div className="w-full px-3 pb-[14px] sm:px-[18px] -mt-2">{extra}</div>}
        <Divider className="m-0" />
    </>
);

export default SummaryRow;
