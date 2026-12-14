import { useMemo, useState } from 'react';

import { SearchOutlined } from '@ant-design/icons';
import { Button, Col, Flex, Input, Tooltip, Typography } from 'antd';
import type { TableProps } from 'antd';

import GenericTable from '@components/atomic/GenericTable';
import ConfirmationModal from '@components/molecular/modals/ConfirmationModal';

import LeaveTypeDrawer from './LeaveTypeDrawer';
import { InfoTip } from './LeaveTypeFields';
import {
    accrualText,
    carryoverText,
    GENDER_LABELS,
    isMaternity,
    numberOfDaysText,
    subtitleOf,
} from './leaveTypeText';
import LeaveTypeViewModal from './LeaveTypeViewModal';
import { LeaveType, LeaveTypeInput } from '../../../api/leaveTypes';
import { useLeaveTypes } from '../../../hooks/leaveSettings/useLeaveTypes';

// Drawer target: a type id, 'new' for Add leave type, or closed.
type DrawerTarget = string | 'new' | null;

// Payroll settings › Leave Policies: the company's leave types. Everything is per type;
// company-wide leave rules come later in their own settings.
const LeaveTypesTab = () => {
    const {
        leaveTypes,
        headcount,
        maternityRequired,
        absenceLadderIds,
        loading,
        saving,
        addType,
        saveType,
        changeActive,
        removeType,
    } = useLeaveTypes();

    const [search, setSearch] = useState('');
    const [drawer, setDrawer] = useState<DrawerTarget>(null);
    const [viewing, setViewing] = useState<LeaveType | null>(null);
    const [deleting, setDeleting] = useState<LeaveType | null>(null);

    // The drawer always shows the latest saved copy (Enable / Disable saves straight away).
    const editing =
        drawer && drawer !== 'new' ? (leaveTypes.find(type => type.id === drawer) ?? null) : null;

    const rows = useMemo(() => {
        const text = search.trim().toLowerCase();
        return text
            ? leaveTypes.filter(type => type.name.toLowerCase().includes(text))
            : leaveTypes;
    }, [leaveTypes, search]);

    const deleteBlockedReason = (type: LeaveType) => {
        if (isMaternity(type)) return "Maternity is statutory leave: it can't be deleted.";
        if (type.isUsed)
            return "Already used in leave requests, so it can't be deleted. Open Edit to disable it instead.";
        if (absenceLadderIds.includes(type.id)) {
            return 'Used for absent and late days (ESS Settings). Take it off that list first.';
        }
        if (leaveTypes.length <= 1) return 'Keep at least one leave type.';
        return null;
    };

    const handleSave = async (input: LeaveTypeInput) => {
        const saved = editing ? await saveType(editing, input) : await addType(input);
        if (saved) setDrawer(null);
        return saved;
    };

    const handleDelete = async () => {
        if (!deleting) return;
        const done = await removeType(deleting);
        if (done) setDeleting(null);
    };

    const columns: TableProps<LeaveType>['columns'] = [
        {
            title: 'Leave type',
            key: 'name',
            render: (_value, type) => (
                <Flex vertical gap={2}>
                    <Typography.Text className="font-medium">{type.name}</Typography.Text>
                    <Typography.Text type="secondary" className="text-xs">
                        {subtitleOf(type, maternityRequired)}
                    </Typography.Text>
                </Flex>
            ),
        },
        { title: 'Number of days', key: 'days', render: (_value, type) => numberOfDaysText(type) },
        {
            title: 'Accrual type and rate',
            key: 'accrual',
            render: (_value, type) => accrualText(type),
        },
        {
            title: 'Leave balance carryover',
            key: 'carryover',
            render: (_value, type) => carryoverText(type),
        },
        {
            title: 'Applicable gender',
            key: 'gender',
            render: (_value, type) => GENDER_LABELS[type.applicableGender],
        },
        {
            title: 'Action',
            key: 'action',
            render: (_value, type) => {
                const blocked = deleteBlockedReason(type);
                return (
                    <Flex gap={4} wrap="wrap">
                        <Button
                            type="link"
                            danger
                            className="px-1"
                            onClick={() => setViewing(type)}
                        >
                            View
                        </Button>
                        <Button
                            type="link"
                            danger
                            className="px-1"
                            onClick={() => setDrawer(type.id)}
                        >
                            Edit
                        </Button>
                        <Tooltip title={blocked}>
                            <Button
                                type="link"
                                danger
                                className="px-1"
                                disabled={!!blocked}
                                onClick={() => setDeleting(type)}
                            >
                                Delete
                            </Button>
                        </Tooltip>
                    </Flex>
                );
            },
        },
    ];

    return (
        <Flex vertical gap={16}>
            <Flex gap={10} justify="space-between" className="flex-col sm:flex-row">
                <Col span={24} sm={18} md={20} lg={18} xl={20} className="p-0">
                    <Input
                        placeholder="Search by name"
                        suffix={<SearchOutlined />}
                        allowClear
                        value={search}
                        onChange={event => setSearch(event.target.value)}
                    />
                </Col>
                <Flex align="center" justify="end" gap={6}>
                    <InfoTip
                        label="About leave types"
                        title="Everything here is per leave type. Every type is paid; loss of pay is requested separately."
                    />
                    <Button type="primary" danger onClick={() => setDrawer('new')}>
                        Add leave type
                    </Button>
                </Flex>
            </Flex>

            <GenericTable
                rowKey={(type: LeaveType) => type.id}
                columns={columns}
                dataSource={rows}
                loading={loading}
                pagination={{ pageSize: 10, hideOnSinglePage: true }}
                scroll={{ x: 900 }}
            />

            {drawer && (drawer === 'new' || editing) && (
                <LeaveTypeDrawer
                    key={drawer}
                    open
                    type={editing}
                    maternityRequired={maternityRequired}
                    headcount={headcount}
                    inAbsenceLadder={!!editing && absenceLadderIds.includes(editing.id)}
                    saving={saving}
                    onClose={() => setDrawer(null)}
                    onSave={handleSave}
                    onToggleActive={isActive =>
                        editing ? changeActive(editing, isActive) : Promise.resolve(false)
                    }
                />
            )}

            {viewing && (
                <LeaveTypeViewModal
                    type={viewing}
                    maternityRequired={maternityRequired}
                    headcount={headcount}
                    onClose={() => setViewing(null)}
                    onEdit={() => {
                        setDrawer(viewing.id);
                        setViewing(null);
                    }}
                />
            )}

            <ConfirmationModal
                isOpen={!!deleting}
                handleCancel={() => setDeleting(null)}
                title={`Delete ${deleting?.name ?? 'this leave type'}?`}
                description="This can't be undone. If you might use it again, disable it instead."
                handleSubmit={handleDelete}
                isLoading={saving}
                okText="Delete"
            />
        </Flex>
    );
};

export default LeaveTypesTab;
