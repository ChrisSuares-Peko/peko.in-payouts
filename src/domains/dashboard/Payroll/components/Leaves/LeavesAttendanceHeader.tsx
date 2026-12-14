import { PlusOutlined } from '@ant-design/icons';
import { Button, Flex, Typography } from 'antd';

interface HeaderProps {
    onAddLeave: () => void;
}

// Payroll → Leave header, as in the prototype: title, one line, and Add leave on every sub-tab.
const LeavesAttendanceHeader = ({ onAddLeave }: HeaderProps) => (
    <Flex className="justify-between md:flex-row" align="center" gap={12} wrap>
        <Flex vertical gap={4} className="mb-4">
            <Typography.Text className="text-neutral-700 text-xl font-medium">
                Leave
            </Typography.Text>
            <Typography.Text type="secondary" className="text-sm">
                Everyone’s leave and balances. Approve requests that reach your team, add leave, and
                cancel it.
            </Typography.Text>
        </Flex>

        <Flex gap={10} className="justify-end">
            <Button type="primary" icon={<PlusOutlined />} onClick={onAddLeave}>
                Add leave
            </Button>
        </Flex>
    </Flex>
);

export default LeavesAttendanceHeader;
