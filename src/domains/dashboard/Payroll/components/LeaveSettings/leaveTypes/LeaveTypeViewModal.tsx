import { Button, Descriptions, Flex, Modal, Tag, Typography } from 'antd';

import { isMaternity, usageNoteOf, viewGroupsOf } from './leaveTypeText';
import { LeaveType } from '../../../api/leaveTypes';

type LeaveTypeViewModalProps = {
    type: LeaveType;
    maternityRequired: boolean;
    headcount: number;
    onClose: () => void;
    onEdit: () => void;
};

// View: every rule of the type, read-only, grouped as in the drawer — label on the left,
// value on the right, like the prototype. Edit opens the same type in the drawer.
const LeaveTypeViewModal = ({
    type,
    maternityRequired,
    headcount,
    onClose,
    onEdit,
}: LeaveTypeViewModalProps) => (
    <Modal
        open
        width={520}
        destroyOnClose
        onCancel={onClose}
        title={
            <Flex align="center" gap={8}>
                <span>{type.name}</span>
                {isMaternity(type) && <Tag className="m-0">Statutory leave</Tag>}
            </Flex>
        }
        footer={[
            <Button key="close" onClick={onClose}>
                Close
            </Button>,
            <Button key="edit" type="primary" danger onClick={onEdit}>
                Edit
            </Button>,
        ]}
    >
        <Flex vertical gap={14} className="mt-4">
            {viewGroupsOf(type, maternityRequired, headcount).map(group => (
                <Descriptions
                    key={group.title}
                    title={
                        <span className="text-[15px] font-semibold text-textHeadings">
                            {group.title}
                        </span>
                    }
                    column={1}
                    size="small"
                    colon={false}
                    styles={{
                        label: { width: 150, paddingBottom: 4 },
                        content: { paddingBottom: 4 },
                    }}
                    items={group.rows.map(([label, value]) => ({
                        key: label,
                        label: <span className="text-[13px]">{label}</span>,
                        children: <span className="text-[13px] text-textHeadings">{value}</span>,
                    }))}
                />
            ))}
            <Typography.Text type="secondary" className="text-[13px]">
                {usageNoteOf(type)}
            </Typography.Text>
        </Flex>
    </Modal>
);

export default LeaveTypeViewModal;
