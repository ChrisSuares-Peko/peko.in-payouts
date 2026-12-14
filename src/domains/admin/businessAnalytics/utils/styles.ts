// Shared class strings for the analytics cards and tables, following the admin Sales Insight cards.
// Only theme tokens — no literal colours — so white-label builds pick up their own brand colour.

// White cards with a 0.5px admin-grey border and a soft shadow based on the legal service template
// cards (legalService/components/landingPage/TemplateCard.tsx), reduced to 8px blur at 2% opacity.
export const CARD_CLASS =
    'h-full rounded-[20px] !border-[0.5px] !border-solid !border-borderGray shadow-[0px_2px_8px_0px_rgba(0,0,0,0.02)]';

export const HIGHLIGHT_CARD_CLASS = '!border-brandColor/20 !bg-brandColor/5';

export const TILE_CLASS = 'rounded-[10px] bg-surfaceGray px-3 py-2.5';

export const CARD_TITLE_CLASS = 'text-base font-semibold';

export const CARD_SUBTITLE_CLASS = 'text-xs text-textGray';

const TABLE_BASE_CLASSES = [
    '[&_.ant-table]:!bg-transparent',
    '[&_.ant-table-thead>tr>th]:!bg-transparent',
    '[&_.ant-table-thead>tr>th]:!font-medium',
    '[&_.ant-table-thead>tr>th]:!text-textGray',
    '[&_.ant-table-thead>tr>th]:before:!hidden',
    // The app sets every table cell to 68.8px; these summary tables use natural row height.
    '[&_.ant-table-tbody_.ant-table-cell]:!h-auto',
    '[&_.ant-table-tbody>tr>td]:!py-3',
    '[&_.ant-table-tbody>tr:last-child>td]:!border-b-0',
];

export const TABLE_CLASS = [
    ...TABLE_BASE_CLASSES,
    '[&_.ant-table-tbody>tr:hover>td]:!bg-transparent',
].join(' ');

export const LABELLED_TABLE_CLASS = [
    TABLE_CLASS,
    '[&_.ant-table-thead>tr>th]:!text-[11px]',
    '[&_.ant-table-thead>tr>th]:!uppercase',
    '[&_.ant-table-thead>tr>th]:!tracking-wide',
].join(' ');

export const CLICKABLE_TABLE_CLASS = [
    ...TABLE_BASE_CLASSES,
    '[&_.ant-table-tbody>tr]:cursor-pointer',
    '[&_.ant-table-tbody>tr:hover>td]:!bg-brandColor/5',
    '[&_.ant-table-tbody>tr:focus-visible>td]:!bg-brandColor/5',
    '[&_.ant-table-tbody>tr]:outline-none',
].join(' ');

export const TOTAL_ROW_CLASS = '[&>td]:!bg-surfaceGray [&:hover>td]:!bg-surfaceGray';
