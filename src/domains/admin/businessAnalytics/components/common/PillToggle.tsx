import { Segmented } from 'antd';

interface PillToggleProps<T extends string> {
    options: { label: string; value: T }[];
    value: T;
    onChange?: (value: T) => void;
    // 'dark' for the primary choice (GMV, Renewed vs lost…), 'brand' for the time grain and page tabs.
    tone?: 'dark' | 'brand';
    size?: 'sm' | 'md';
    disabled?: boolean;
}

// Unselected text colour is scoped with :not(selected) so it never overrides the selected item's white.
// max-w-full + overflow-x-auto only kick in when a toggle is wider than its card (small phones).
const BASE =
    'max-w-full overflow-x-auto overflow-y-hidden rounded-full border border-borderGray bg-surfaceGray p-[3px] [&_.ant-segmented-item]:!rounded-full [&_.ant-segmented-thumb]:!rounded-full [&_.ant-segmented-item-selected]:!rounded-full [&_.ant-segmented-item:not(.ant-segmented-item-selected)]:!text-textGray [&_.ant-segmented-item:not(.ant-segmented-item-selected):hover]:!bg-transparent [&_.ant-segmented-item-selected]:!text-white [&_.ant-segmented-item-selected_.ant-segmented-item-label]:!font-semibold [&_.ant-segmented-item-selected_.ant-segmented-item-label]:!text-white';

// Tailwind's text-xs/text-sm also set a line-height, which left the label at the top of antd's taller
// item. Height and line-height are pinned together so the pill hugs the text and the label is centred.
const SIZE = {
    sm: '[&_.ant-segmented-item-label]:!min-h-[28px] [&_.ant-segmented-item-label]:!px-3.5 [&_.ant-segmented-item-label]:!text-[13px] [&_.ant-segmented-item-label]:!leading-[28px]',
    // Page tabs: every option gets the same width so both halves of the pill match.
    // White track so the page tabs stand out on the off-white page background.
    md: '!bg-white [&_.ant-segmented-item]:!w-[124px] [&_.ant-segmented-item-label]:!min-h-[34px] [&_.ant-segmented-item-label]:!px-5 [&_.ant-segmented-item-label]:!text-center [&_.ant-segmented-item-label]:!text-sm [&_.ant-segmented-item-label]:!leading-[34px]',
};

const TONE = {
    dark: '[&_.ant-segmented-item-selected]:!bg-ink [&_.ant-segmented-thumb]:!bg-ink',
    brand: '[&_.ant-segmented-item-selected]:!bg-brandColor [&_.ant-segmented-thumb]:!bg-brandColor',
};

const PillToggle = <T extends string>({
    options,
    value,
    onChange,
    tone = 'dark',
    size = 'sm',
    disabled,
}: PillToggleProps<T>) => (
    <Segmented<T>
        options={options}
        value={value}
        onChange={next => onChange?.(next)}
        disabled={disabled}
        className={`${BASE} ${SIZE[size]} ${TONE[tone]}`}
    />
);

export default PillToggle;
