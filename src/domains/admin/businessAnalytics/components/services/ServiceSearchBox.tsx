import { FocusEvent, KeyboardEvent, MouseEvent, useEffect, useMemo, useRef, useState } from 'react';

import { SearchOutlined } from '@ant-design/icons';
import { AutoComplete, Flex, Input, InputRef } from 'antd';

import TypographyText from '@components/atomic/typography/typographyText';

import { ServiceItem } from '../../types';
import { formatCompactINR, formatCount } from '../../utils/format';
import { groupBySearchLabel, isCollected, matchesName } from '../../utils/services';

interface ServiceSearchBoxProps {
    items: ServiceItem[];
    selected?: ServiceItem;
    onSelect: (item: ServiceItem) => void;
}

const ServiceSearchBox = ({ items, selected, onSelect }: ServiceSearchBoxProps) => {
    const [query, setQuery] = useState(selected?.name ?? '');
    const inputRef = useRef<InputRef>(null);
    const isShowingSelection = (input: HTMLInputElement) => input.value === selected?.name;
    const itemByKey = useMemo(() => new Map(items.map(item => [item.key, item])), [items]);

    useEffect(() => {
        setQuery(selected?.name ?? '');
    }, [selected?.key, selected?.name]);

    const options = useMemo(() => {
        const showAll = query === selected?.name;
        const matches = items.filter(item => showAll || matchesName(item, query));
        return groupBySearchLabel(matches).map(group => ({
            label: group.label,
            options: group.items.map(item => ({
                value: item.key,
                label: (
                    <Flex justify="space-between" align="center" gap={12}>
                        <TypographyText className="truncate text-sm">{item.name}</TypographyText>
                        <TypographyText className="shrink-0 text-xs text-textGray">
                            {formatCount(item.activeCustomers)} active ·{' '}
                            {formatCompactINR(item.amount)}
                            {isCollected(item) && ' collected'}
                        </TypographyText>
                    </Flex>
                ),
            })),
        }));
    }, [items, query, selected?.name]);

    return (
        <AutoComplete
            value={query}
            options={options}
            onChange={value => setQuery(itemByKey.get(value)?.name ?? value)}
            onSelect={(value: string) => {
                const item = itemByKey.get(value);
                if (!item) return;
                setQuery(item.name);
                inputRef.current?.blur();
                onSelect(item);
            }}
            onBlur={() => setQuery(selected?.name ?? '')}
            defaultActiveFirstOption={query !== selected?.name}
            notFoundContent="No service, plan or add-on matches"
            popupMatchSelectWidth
            className="w-full"
        >
            <Input
                ref={inputRef}
                size="large"
                prefix={<SearchOutlined className="text-textGray" />}
                placeholder="Search any service, plan or add-on"
                aria-label="Search services, plans and add-ons"
                className="!rounded-full !border-borderDivider !bg-surfaceGray"
                onFocus={(event: FocusEvent<HTMLInputElement>) => {
                    if (isShowingSelection(event.target)) event.target.select();
                }}
                onMouseUp={(event: MouseEvent<HTMLInputElement>) => {
                    if (!isShowingSelection(event.currentTarget)) return;
                    event.preventDefault();
                    event.currentTarget.select();
                }}
                onKeyDown={(event: KeyboardEvent<HTMLInputElement>) => {
                    if (event.key !== 'Escape') return;
                    event.preventDefault();
                    setQuery(selected?.name ?? '');
                    requestAnimationFrame(() => inputRef.current?.select());
                }}
            />
        </AutoComplete>
    );
};

export default ServiceSearchBox;
