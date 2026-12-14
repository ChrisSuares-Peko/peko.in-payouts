import React, { useCallback, useEffect, useState } from 'react';

import { CloseOutlined } from '@ant-design/icons';
import { Alert, Button, Drawer, Flex, Grid, Segmented, Skeleton, Typography } from 'antd';

import LeaveRequestDrawer, {
    DrawerTarget,
} from '@src/domains/employee/components/leave/LeaveRequestDrawer';
import LeaveTypeDetails from '@src/domains/employee/components/leave/LeaveTypeDetails';
import { LeaveTypeDetails as Details, LeaveTypeDetailsQuery } from '@src/domains/employee/types';
import { useAppSelector } from '@src/hooks/store';

import AdjustBalanceModal from './AdjustBalanceModal';
import { EmployeeLeave, getEmployeeLeave } from '../../api/leaveApis/hrLeaveBalances';
import {
    getHrLeaveDocument,
    getHrLeaveRequest,
    hrCancelCompOffApi,
} from '../../api/leaveApis/hrLeaveRequests';

const { Text } = Typography;

// Payroll → Leave → Balances › click an employee: their yearly leave types, and for the one
// picked the same cards, summary line and log the employee sees in ESS (Leave type details),
// with Adjust balance. Leave rows open the request drawer (read-only, for HR).

type Props = {
    employeeId: string | null;
    onClose: () => void;
    // After an adjustment, the Balances table reloads.
    onChanged: () => void;
};

const EmployeeLeaveDrawer = ({ employeeId, onClose, onChanged }: Props) => {
    const screens = Grid.useBreakpoint();
    const { role, id } = useAppSelector(state => state.reducer.auth);
    const [info, setInfo] = useState<EmployeeLeave | null>(null);
    const [failed, setFailed] = useState(false);
    const [typeId, setTypeId] = useState<string | null>(null);
    const [reloadKey, setReloadKey] = useState(0);
    const [adjusting, setAdjusting] = useState(false);
    const [request, setRequest] = useState<DrawerTarget | null>(null);

    // The employee's types (and the first type picked) — and again after an adjustment.
    const loadInfo = useCallback(async () => {
        if (!employeeId) return;
        setFailed(false);
        try {
            const result = await getEmployeeLeave(
                { userType: role, userId: id },
                employeeId,
                null,
                {
                    show: 'ALL',
                    status: 'ANY',
                    from: null,
                    to: null,
                    page: 1,
                }
            );
            setInfo(result);
            setTypeId(current => current ?? result.types[0]?.id ?? null);
        } catch {
            setFailed(true);
        }
    }, [employeeId, role, id]);

    useEffect(() => {
        setInfo(null);
        setTypeId(null);
        loadInfo();
    }, [loadInfo]);

    const loadDetails = useCallback(
        async (type: string, query: LeaveTypeDetailsQuery): Promise<Details> => {
            const result = await getEmployeeLeave(
                { userType: role, userId: id },
                employeeId as string,
                type,
                query
            );
            if (!result.details) throw new Error('No details');
            return result.details;
        },
        [role, id, employeeId]
    );

    const loadRequest = useCallback(
        (kind: 'LEAVE' | 'CHANGE' | 'COMP_OFF', requestId: string) =>
            getHrLeaveRequest({ userType: role, userId: id }, kind, requestId),
        [role, id]
    );

    const openDocument = useCallback(
        (kind: 'LEAVE' | 'CHANGE' | 'COMP_OFF', requestId: string) =>
            getHrLeaveDocument({ userType: role, userId: id }, kind, requestId),
        [role, id]
    );

    const cancelCompOff = useCallback(
        (claimId: string, reason: string) =>
            hrCancelCompOffApi({ userType: role, userId: id }, claimId, reason),
        [role, id]
    );

    if (!employeeId) return null;
    // Comp off only comes from approved claims (days worked): not adjustable.
    const adjustable = info ? info.types.filter(type => type.kind !== 'COMP_OFF') : [];

    return (
        <>
            <Drawer
                open
                width={screens.xs ? '100%' : 960}
                title={info?.employee.name || 'Leave'}
                onClose={onClose}
                closable={false}
                extra={
                    <Flex gap={8} align="center">
                        {adjustable.length > 0 && (
                            <Button onClick={() => setAdjusting(true)}>Adjust balance</Button>
                        )}
                        <Button
                            type="text"
                            size="small"
                            icon={<CloseOutlined />}
                            aria-label="Close"
                            onClick={onClose}
                        />
                    </Flex>
                }
                styles={{ header: { padding: '16px 24px' }, body: { padding: '16px 24px' } }}
                destroyOnClose
            >
                {failed && (
                    <Alert
                        type="error"
                        message="This employee’s leave couldn’t be loaded."
                        action={
                            <Button size="small" onClick={loadInfo}>
                                Try again
                            </Button>
                        }
                    />
                )}
                {!failed && !info && <Skeleton active paragraph={{ rows: 8 }} />}
                {info && info.types.length === 0 && (
                    <Text type="secondary">No yearly leave types apply to this employee.</Text>
                )}
                {info && typeId && (
                    <Flex vertical gap={16}>
                        <div className="max-w-full overflow-x-auto">
                            <Segmented
                                value={typeId}
                                onChange={value => setTypeId(value as string)}
                                options={info.types.map(type => ({
                                    value: type.id,
                                    label: type.name,
                                }))}
                                aria-label="Leave type"
                            />
                        </div>
                        <LeaveTypeDetails
                            key={typeId}
                            typeId={typeId}
                            reloadKey={reloadKey}
                            embedded
                            loadDetails={loadDetails}
                            onBack={onClose}
                            onApply={() => undefined}
                            onOpenRequest={(requestId, kind) =>
                                setRequest({ kind: kind || 'LEAVE', id: requestId })
                            }
                            onNotFound={() => undefined}
                        />
                    </Flex>
                )}
            </Drawer>

            <LeaveRequestDrawer
                key={request ? `${request.kind}:${request.id}` : 'closed'}
                target={request}
                overview={null}
                mode="APPROVER"
                loadDetail={loadRequest}
                openDocument={openDocument}
                onClose={() => setRequest(null)}
                onOpen={setRequest}
                onHrCancelCompOff={cancelCompOff}
                onChanged={() => {
                    setReloadKey(n => n + 1);
                    loadInfo();
                    onChanged();
                }}
            />
            {adjusting && info && (
                <AdjustBalanceModal
                    employee={info.employee}
                    types={adjustable}
                    presetTypeId={adjustable.some(type => type.id === typeId) ? typeId : null}
                    onClose={() => setAdjusting(false)}
                    onSaved={() => {
                        setAdjusting(false);
                        setReloadKey(n => n + 1);
                        loadInfo();
                        onChanged();
                    }}
                />
            )}
        </>
    );
};

export default EmployeeLeaveDrawer;
