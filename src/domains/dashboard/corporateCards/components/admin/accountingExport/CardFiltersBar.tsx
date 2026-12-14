import { SearchOutlined } from '@ant-design/icons';
import { Button, DatePicker, Input, Select, Typography } from 'antd';
import dayjs from 'dayjs';

import {
    CardFilterOption,
    ExportFilters,
    MemberFilterOption,
} from '../../../../Reports/accountingExport/types';
import { CARD_CLASS } from '../../../../Reports/accountingExport/utils/ui';

const { RangePicker } = DatePicker;
const { Text } = Typography;

const DATE_FORMAT = 'YYYY-MM-DD';

interface CardFiltersBarProps {
    filters: ExportFilters;
    searchText: string;
    categories: string[];
    cards: CardFilterOption[];
    members: MemberFilterOption[];
    disabled?: boolean;
    onChange: (patch: Partial<ExportFilters>) => void;
    onSearchChange: (value: string) => void;
    onReset: () => void;
}

const removeEmojis = (value: string) =>
    value.replace(/[\p{Emoji_Presentation}\p{Extended_Pictographic}]/gu, '');

export const cardOptions = (cards: CardFilterOption[]) =>
    cards
        .filter(
            (card, index, list) =>
                card.last4 && list.findIndex(c => c.last4 === card.last4) === index
        )
        .map(card => ({
            value: card.last4 as string,
            label: `•••• ${card.last4} · ${card.holderName ?? 'Unknown'}`,
        }));

export const memberOptions = (members: MemberFilterOption[]) =>
    members.map(member => ({
        value: member.userId,
        label: member.name ?? `Member ${member.userId}`,
    }));

const CardFiltersBar = ({
    filters,
    searchText,
    categories,
    cards,
    members,
    disabled = false,
    onChange,
    onSearchChange,
    onReset,
}: CardFiltersBarProps) => (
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
        <div className="flex flex-[0_1_220px] flex-col gap-2">
            <Text className="text-sm text-textBody">Card</Text>
            <Select
                aria-label="Card"
                className="w-full"
                disabled={disabled}
                value={filters.cardLast4 ?? ''}
                popupMatchSelectWidth={false}
                options={[{ value: '', label: 'All cards' }, ...cardOptions(cards)]}
                onChange={value => onChange({ cardLast4: value })}
            />
        </div>
        <div className="flex flex-[0_1_200px] flex-col gap-2">
            <Text className="text-sm text-textBody">Member</Text>
            <Select
                aria-label="Member"
                className="w-full"
                showSearch
                optionFilterProp="label"
                disabled={disabled}
                value={filters.userId ?? ''}
                popupMatchSelectWidth={false}
                options={[{ value: '', label: 'All members' }, ...memberOptions(members)]}
                onChange={value => onChange({ userId: value })}
            />
        </div>
        <div className="flex max-w-[320px] flex-[1_1_240px] flex-col gap-2">
            <Text className="text-sm text-textBody">Search</Text>
            <Input
                aria-label="Search"
                allowClear
                disabled={disabled}
                placeholder="Merchant, member or #CC id"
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

export default CardFiltersBar;
