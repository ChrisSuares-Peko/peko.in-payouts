import { useState } from 'react';

import { CheckOutlined, CopyOutlined, EyeInvisibleOutlined, EyeOutlined } from '@ant-design/icons';
import { Button, Typography } from 'antd';

import { maskVpa } from '../../utils/onboarding';

const { Text } = Typography;

const MaskedUpiId = ({ vpa }: { vpa: string }) => {
    const [revealed, setRevealed] = useState(false);

    return (
        <div className="flex w-full flex-col items-center gap-1 rounded-2xl border border-borderCard bg-white px-4 py-3">
            <Text className="text-xs text-textGreyLight">Your wallet UPI ID</Text>
            <div className="flex min-w-0 max-w-full items-center gap-1">
                <Text
                    className="break-words text-base font-semibold tracking-wide text-textHeadings"
                    copyable={{
                        text: vpa,
                        tooltips: ['Copy UPI ID', 'Copied'],
                        icon: [
                            <CopyOutlined key="copy" className="text-textBody" />,
                            <CheckOutlined key="copied" className="text-success" />,
                        ],
                    }}
                >
                    {revealed ? vpa : maskVpa(vpa)}
                </Text>
                <Button
                    type="text"
                    size="small"
                    aria-label={revealed ? 'Hide UPI ID' : 'Show UPI ID'}
                    icon={revealed ? <EyeInvisibleOutlined /> : <EyeOutlined />}
                    onClick={() => setRevealed(current => !current)}
                    className="text-textBody"
                />
            </div>
        </div>
    );
};

export default MaskedUpiId;
