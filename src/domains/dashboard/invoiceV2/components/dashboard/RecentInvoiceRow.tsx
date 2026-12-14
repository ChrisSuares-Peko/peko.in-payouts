import React from 'react';

import { Flex, Tag, Typography } from 'antd';

import { STATUS_STYLE } from '../../constants/style';
import { formatAmount, toTitleCase } from '../../utils/helperFunctions';

interface RecentInvoiceRowProps {
    name: string;
    date: string;
    amount: number;
    isCredit: boolean;
    invoiceNumber?: string;
    status?: string;
}

const RecentInvoiceRow: React.FC<RecentInvoiceRowProps> = ({
    name,
    date,
    amount,
    isCredit,
    invoiceNumber,
    status,
}) => {
    const statusLabel = status ? toTitleCase(status) : '';

    return (
        <Flex
            justify="space-between"
            align="center"
            gap={12}
            className="bg-white rounded-xl px-4 py-3 min-w-0"
        >
            <Flex vertical gap={4} className="min-w-0 flex-1">
                <Typography.Text className="text-[#101828] text-base font-normal leading-6 block truncate">
                    {name}
                </Typography.Text>
                <Typography.Text className="text-[#A1A1AA] text-[11px] font-normal leading-4 block truncate">
                    {invoiceNumber ? `${invoiceNumber} · ${date}` : date}
                </Typography.Text>
            </Flex>
            <Flex vertical align="flex-end" gap={4} className="flex-shrink-0">
                <Typography.Text
                    className={`text-base font-semibold leading-6 ${isCredit ? 'text-brandColor' : 'text-[#038E36]'}`}
                >
                    {formatAmount(amount)}
                </Typography.Text>
                {statusLabel && (
                    <Tag
                        className={`m-0 rounded-full text-[11px] leading-4 font-medium border-0 px-2 ${STATUS_STYLE[statusLabel] ?? 'bg-[#F4F4F5] text-[#71717A]'}`}
                    >
                        {statusLabel}
                    </Tag>
                )}
            </Flex>
        </Flex>
    );
};

export default React.memo(RecentInvoiceRow);
