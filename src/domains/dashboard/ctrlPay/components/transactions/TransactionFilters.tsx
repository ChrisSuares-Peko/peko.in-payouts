import { ReactNode } from 'react';

import { SearchOutlined } from '@ant-design/icons';
import { Button, DatePicker, Input, Select } from 'antd';
import dayjs, { Dayjs } from 'dayjs';

import { removeEmoji } from '@utils/regex';

import { TransactionKind, TransactionMethodOption, TransactionStatus } from '../../types';
import { TRANSACTION_KINDS, TRANSACTION_STATUSES } from '../../utils/constants';

const { RangePicker } = DatePicker;

export interface TransactionFilterValues {
    range: [Dayjs, Dayjs] | null;
    kind?: TransactionKind;
    method?: string;
    status?: TransactionStatus;
    search: string;
}

export const EMPTY_TRANSACTION_FILTERS: TransactionFilterValues = { range: null, search: '' };

const FilterField = ({ label, children }: { label: string; children: ReactNode }) => (
    <div className="flex flex-col gap-1.5">
        <span className="text-sm text-textBody">{label}</span>
        {children}
    </div>
);

const toOptions = <T extends string>(values: T[]) => values.map(value => ({ label: value, value }));

interface TransactionFiltersProps {
    values: TransactionFilterValues;
    methodOptions: TransactionMethodOption[] | null;
    isLoadingMethods: boolean;
    onChange: (patch: Partial<TransactionFilterValues>) => void;
    onClear: () => void;
}

const TransactionFilters = ({
    values,
    methodOptions,
    isLoadingMethods,
    onChange,
    onClear,
}: TransactionFiltersProps) => (
    <div className="grid grid-cols-1 gap-4 rounded-2xl border border-borderCard bg-white p-5 sm:grid-cols-2 lg:grid-cols-3">
        <FilterField label="Date">
            <RangePicker
                className="w-full"
                placeholder={['Start date', 'End date']}
                value={values.range}
                format="DD MMM YYYY"
                disabledDate={current => current > dayjs().endOf('day')}
                onChange={range =>
                    onChange({
                        range: range?.[0] && range?.[1] ? [range[0], range[1]] : null,
                    })
                }
            />
        </FilterField>
        <FilterField label="Type">
            <Select
                allowClear
                placeholder="All"
                value={values.kind}
                options={toOptions(TRANSACTION_KINDS)}
                onChange={kind => onChange({ kind })}
            />
        </FilterField>
        <FilterField label="Method">
            <Select
                allowClear
                placeholder={!isLoadingMethods && !methodOptions ? 'Unavailable' : 'All'}
                value={values.method}
                loading={isLoadingMethods}
                disabled={!isLoadingMethods && !methodOptions}
                options={methodOptions ?? []}
                onChange={method => onChange({ method })}
            />
        </FilterField>
        <FilterField label="Status">
            <Select
                allowClear
                placeholder="All"
                value={values.status}
                options={toOptions(TRANSACTION_STATUSES)}
                onChange={status => onChange({ status })}
            />
        </FilterField>
        <FilterField label="Search">
            <Input
                allowClear
                prefix={<SearchOutlined className="text-textGreyLight" />}
                placeholder="Payee, payer or transaction ID"
                value={values.search}
                maxLength={60}
                onChange={event =>
                    onChange({ search: event.target.value.replace(removeEmoji, '') })
                }
            />
        </FilterField>
        <div className="flex items-end">
            <Button onClick={onClear} className="w-full font-medium sm:w-auto">
                Clear
            </Button>
        </div>
    </div>
);

export default TransactionFilters;
