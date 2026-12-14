import { Flex, Typography } from 'antd';

import GenericTable from '@components/atomic/GenericTable';

import { PaymentsReceivedRow } from '../../types/paymentsReceived';
import getPaymentsReceivedColumns, {
    TABLE_HEADER_STYLE,
} from '../../utils/table_column/paymentsReceivedColumns';

interface Props {
    data: PaymentsReceivedRow[];
    total: number;
    page: number;
    pageSize: number;
    loading: boolean;
    onPageChange: (page: number, pageSize: number) => void;
}

const PaymentsReceivedTable = ({ data, total, page, pageSize, loading, onPageChange }: Props) => {
    const columns = getPaymentsReceivedColumns();

    return (
        <Flex vertical gap={20}>
            <Flex
                vertical
                className="rounded-2xl overflow-hidden outline outline-1 outline-[#EFF1F4] [&>div:first-child]:hidden"
            >
                <GenericTable
                    dataSource={data.map(r => ({ ...r, key: r.id }))}
                    columns={columns}
                    rowKey="key"
                    pagination={{
                        current: page,
                        pageSize,
                        total,
                        showSizeChanger: true,
                        onChange: onPageChange,
                    }}
                    loading={loading}
                    className="w-full"
                    locale={{
                        emptyText: (
                            <Flex vertical align="center" className="py-10">
                                <Typography.Text className="text-[#94A3B8] text-sm">
                                    No payments recorded yet
                                </Typography.Text>
                            </Flex>
                        ),
                    }}
                    components={{
                        header: {
                            cell: ({
                                style,
                                ...rest
                            }: React.ThHTMLAttributes<HTMLTableCellElement>) => (
                                <th {...rest} style={{ ...style, ...TABLE_HEADER_STYLE }} />
                            ),
                        },
                    }}
                />
            </Flex>
        </Flex>
    );
};

export default PaymentsReceivedTable;
