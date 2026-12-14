import React from 'react';

import { CreditCardOutlined, MobileOutlined } from '@ant-design/icons';

import { RazorpayAutoPayMethod } from '../../../types/razorpay';

type Props = {
    // null when auto-renewal is not the chosen payment option
    selectedMethod: RazorpayAutoPayMethod | null;
    onSelect: (method: RazorpayAutoPayMethod) => void;
};

const TILES: { method: RazorpayAutoPayMethod; title: string; icon: React.ReactNode }[] = [
    {
        method: 'CARD',
        title: 'Debit / Credit Card',
        icon: <CreditCardOutlined className="text-2xl text-[#1e293b]" />,
    },
    {
        method: 'UPI',
        title: 'UPI AutoPay',
        icon: <MobileOutlined className="text-2xl text-[#1e293b]" />,
    },
];

// Razorpay white-label: the mandate method is fixed when the order is created, so it is chosen here
const RazorpayAutoPayTiles = ({ selectedMethod, onSelect }: Props) => (
    <>
        {TILES.map(({ method, title, icon }) => (
            <div
                key={method}
                role="button"
                tabIndex={0}
                onClick={() => onSelect(method)}
                onKeyDown={event => {
                    if (event.key === 'Enter' || event.key === ' ') {
                        event.preventDefault();
                        onSelect(method);
                    }
                }}
                className={`flex w-full items-center gap-3 rounded-[14px] border border-solid px-[18px] py-4 cursor-pointer transition-colors ${
                    selectedMethod === method ? 'border-bgOrange2' : 'border-[#e6e9f5]'
                }`}
            >
                {icon}
                <div className="flex flex-col gap-1">
                    <span className="text-sm font-medium text-[#1e293b]">{title}</span>
                    <span className="text-[11px] text-[#737373]">
                        Auto-renewal (recurring payment)
                    </span>
                </div>
            </div>
        ))}
    </>
);

export default RazorpayAutoPayTiles;
