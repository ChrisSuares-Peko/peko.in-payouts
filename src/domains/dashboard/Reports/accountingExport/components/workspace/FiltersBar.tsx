import { SearchOutlined } from '@ant-design/icons';
import { Button, DatePicker, Input, Select, Typography } from 'antd';
import dayjs from 'dayjs';

import { ExportFilters, PaymentModeFilter } from '../../types';
import { CARD_CLASS } from '../../utils/ui';

const { RangePicker } = DatePicker;
const { Text } = Typography;

const DATE_FORMAT = 'YYYY-MM-DD';

export const PAYMENT_MODE_OPTIONS: { value: PaymentModeFilter | ''; label: string }[] = [
    { value: '', label: 'All modes' },
    { value: 'WALLET', label: 'Wallet' },
    { value: 'GATEWAY', label: 'Online, card or bank' },
    { value: 'GATEWAY_WALLET', label: 'Online + Wallet' },
    { value: 'BANK_TRANSFER', label: 'Bank transfer' },
];

interface FiltersBarProps {
    filters: ExportFilters;
    searchText: string;
    categories: string[];
    disabled?: boolean;
    onChange: (patch: Partial<ExportFilters>) => void;
    onSearchChange: (value: string) => void;
    onReset: () => void;
}

const removeEmojis = (value: string) =>
    value.replace(/[\p{Emoji_Presentation}\p{Extended_Pictographic}]/gu, '');

const FiltersBar = ({
    filters,
    searchText,
    categories,
    disabled = false,
    onChange,
    onSearchChange,
    onReset,
}: FiltersBarProps) => (
    <section
        aria-label="Filters"
        className={`flex flex-wrap items-end gap-4 px-6 py-4 ${CARD_CLASS}`}
    >
        <div className="flex flex-[0_1_280px] flex-col gap-2">
            <Text className="text-sm text-textBody">Date range</Text>
            <RangePicker
                className="w-full"
                format={DATE_FORMAT}
                allowClear={false}
                disabled={disabled}
                disabledDate={current => current && current > dayjs().endOf('day')}
                value={[dayjs(filters.from, DATE_FORMAT), dayjs(filters.to, DATE_FORMAT)]}
                onChange={(_, [from, to]) => {
                    if (from && to) onChange({ from, to });
                }}
            />
        </div>
        <div className="flex flex-[0_1_200px] flex-col gap-2">
            <Text className="text-sm text-textBody">Category</Text>
            <Select
                aria-label="Category"
                className="w-full"
                disabled={disabled}
                value={filters.category}
                popupMatchSelectWidth={false}
                options={[
                    { value: '', label: 'All categories' },
                    ...categories.map(category => ({ value: category, label: category })),
                ]}
                onChange={value => onChange({ category: value })}
            />
        </div>
        <div className="flex flex-[0_1_180px] flex-col gap-2">
            <Text className="text-sm text-textBody">Payment mode</Text>
            <Select
                aria-label="Payment mode"
                className="w-full"
                disabled={disabled}
                value={filters.paymentMode}
                popupMatchSelectWidth={false}
                options={PAYMENT_MODE_OPTIONS}
                onChange={value => onChange({ paymentMode: value })}
            />
        </div>
        <div className="flex max-w-[320px] flex-[1_1_240px] flex-col gap-2">
            <Text className="text-sm text-textBody">Search</Text>
            <Input
                aria-label="Search"
                allowClear
                disabled={disabled}
                placeholder="Order ID, operator or vendor"
                suffix={<SearchOutlined className="text-textGreyLight" />}
                value={searchText}
                onChange={event => onSearchChange(removeEmojis(event.target.value))}
            />
        </div>
        <div className="flex-1" />
        <Button disabled={disabled} onClick={onReset}>
            Reset
        </Button>
    </section>
);

export default FiltersBar;
