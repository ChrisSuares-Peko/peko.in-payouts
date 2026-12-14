import { SearchOutlined } from '@ant-design/icons';
import { Col, DatePicker, Input, Row, Select } from 'antd';
import dayjs from 'dayjs';

import { DropDown } from '@customtypes/general';

type PartnerOption = { value: string | number; label: string };

type Props = {
    handleSearch?: (e: any) => void;
    searchText?: string;
    searchCorporate?: string;
    handleDateChange?: (dates: any, dateStrings: any) => void;
    setSearchCorporate?: (val: string) => void;
    handleCategoryFilters?: (val: string) => void;
    categoryDatas?: DropDown | undefined;
    from?: string;
    to?: string;
    partnerData?: PartnerOption[];
    partnerId?: string;
    handlePartnerChange?: (val: string) => void;
};

const dateFormat = 'YYYY-MM-DD';

const SubscriptionRefundHeader = ({
    searchText,
    handleSearch,
    handleDateChange,
    setSearchCorporate,
    handleCategoryFilters,
    searchCorporate,
    categoryDatas,
    from,
    to,
    partnerData,
    partnerId,
    handlePartnerChange,
}: Props) => (
    <Row gutter={[20, 20]} justify="end" className="mb-5">
        <Col className="w-full sm:w-fit">
            <Select
                allowClear
                placeholder="Select Partner"
                className="w-full sm:min-w-44"
                value={partnerId || undefined}
                options={(partnerData || []).map(p => ({ value: String(p.value), label: p.label }))}
                onChange={value => handlePartnerChange?.(value)}
            />
        </Col>
        <Col className="w-full sm:w-fit">
            {categoryDatas && (
                <Select
                    allowClear
                    searchValue={searchCorporate}
                    onSearch={setSearchCorporate}
                    options={(categoryDatas || []).map(d => ({ value: d.value, label: d.label }))}
                    placeholder="Select Corporate"
                    loading={categoryDatas.length < 0}
                    className="w-full"
                    onChange={handleCategoryFilters}
                    defaultActiveFirstOption={false}
                    filterOption={false}
                    showSearch
                />
            )}
        </Col>
        <Col className="w-full sm:w-fit">
            <DatePicker.RangePicker
                onChange={handleDateChange}
                format={dateFormat}
                defaultValue={
                    from && to ? [dayjs(from, dateFormat), dayjs(to, dateFormat)] : undefined
                }
                className="w-full"
            />
        </Col>
        <Col className="w-full sm:w-fit">
            <Input
                value={searchText}
                placeholder="Search by plan or transaction id"
                suffix={<SearchOutlined />}
                onChange={handleSearch}
                allowClear
                type="text"
                variant="outlined"
                maxLength={100}
                name="subscription-refund-search"
                autoComplete="off"
                readOnly
                onFocus={e => e.target.removeAttribute('readonly')}
            />
        </Col>
    </Row>
);

export default SubscriptionRefundHeader;
