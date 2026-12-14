import { useMemo } from 'react';

import { SearchOutlined } from '@ant-design/icons';
import { DatePicker, Flex, Input, Select } from 'antd';
import dayjs, { Dayjs } from 'dayjs';

import { EligibleService } from '../../types';
import { serviceLabelOf } from '../../utils/walletMeta';

export type TransactionFilters = {
    service: string;
    from: string;
    to: string;
    q: string;
};

type TransactionsToolbarProps = {
    services: EligibleService[];
    value: TransactionFilters;
    onChange: (next: Partial<TransactionFilters>) => void;
};

const DATE_ONLY = 'YYYY-MM-DD';

export const serviceOptions = (services: EligibleService[]) => {
    const keysByLabel = new Map<string, string[]>();
    services.forEach(service => {
        const label = serviceLabelOf(service.key);
        keysByLabel.set(label, [...(keysByLabel.get(label) ?? []), service.key]);
    });
    return [
        { label: 'All services', value: '' },
        ...[...keysByLabel.entries()]
            .sort(([a], [b]) => a.localeCompare(b))
            .map(([label, keys]) => ({ label, value: keys.join(',') })),
    ];
};

const TransactionsToolbar = ({ services, value, onChange }: TransactionsToolbarProps) => {
    const options = useMemo(() => serviceOptions(services), [services]);
    const range: [Dayjs | null, Dayjs | null] = [
        value.from ? dayjs(value.from) : null,
        value.to ? dayjs(value.to) : null,
    ];
    return (
        <Flex gap={8} wrap align="center">
            <Select
                aria-label="Filter by service"
                options={options}
                value={value.service}
                onChange={service => onChange({ service })}
                className="w-full sm:w-[200px]"
            />
            <DatePicker.RangePicker
                aria-label="Filter by date"
                value={range}
                format="DD MMM YYYY"
                placeholder={['Start date', 'End date']}
                allowEmpty={[true, true]}
                onChange={dates =>
                    onChange({
                        from: dates?.[0] ? dates[0].format(DATE_ONLY) : '',
                        to: dates?.[1] ? dates[1].format(DATE_ONLY) : '',
                    })
                }
                className="w-full sm:w-[280px]"
            />
            <Input
                aria-label="Search transactions"
                placeholder="Search transactions"
                prefix={<SearchOutlined className="text-inkMuted" />}
                defaultValue={value.q}
                allowClear
                onChange={event => onChange({ q: event.target.value.trim() })}
                className="w-full sm:w-[240px]"
            />
        </Flex>
    );
};

export default TransactionsToolbar;
