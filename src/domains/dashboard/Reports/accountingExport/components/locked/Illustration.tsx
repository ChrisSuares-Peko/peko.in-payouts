import { PlusOutlined } from '@ant-design/icons';
import { Typography } from 'antd';

import { TILE_CLASS } from '../../utils/ui';
import ProviderAvatar from '../common/ProviderAvatar';

const { Text } = Typography;

const TILES = [
    { slug: 'zoho-books', label: 'Zoho Books' },
    { slug: 'quickbooks-online', label: 'QuickBooks' },
    { slug: 'xero', label: 'Xero' },
];

const Illustration = () => (
    <div
        aria-hidden="true"
        className="hidden flex-1 items-center justify-center gap-4 py-4 md:flex"
    >
        <div className="flex flex-col items-center gap-2">
            <div className="flex h-[88px] w-[88px] items-center justify-center rounded-2xl bg-ink text-[22px] font-bold text-white">
                Peko
            </div>
            <Text className="text-xs text-textBody">Transactions</Text>
        </div>
        <svg
            width="64"
            height="16"
            viewBox="0 0 64 16"
            fill="none"
            stroke="#D9D9D9"
            strokeWidth="1.6"
        >
            <path d="M0 8h60" strokeDasharray="4 4" />
            <path d="M54 2l6 6-6 6" />
        </svg>
        <div className="grid grid-cols-2 gap-2">
            {TILES.map(tile => (
                <div
                    key={tile.label}
                    className={`flex w-28 flex-col items-center gap-2 px-2 py-3 ${TILE_CLASS}`}
                >
                    <ProviderAvatar slug={tile.slug} size={36} />
                    <Text className="text-xs">{tile.label}</Text>
                </div>
            ))}
            <div className="flex w-28 flex-col items-center gap-2 rounded-xl border border-dashed border-borderSubtle px-2 py-3">
                <span className="flex h-8 w-8 items-center justify-center rounded-md bg-gray-100 text-textBody">
                    <PlusOutlined />
                </span>
                <Text className="text-xs text-textBody">More soon</Text>
            </div>
        </div>
    </div>
);

export default Illustration;
