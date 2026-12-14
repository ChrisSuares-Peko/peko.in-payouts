import { useEffect, useState } from 'react';

import { InfoCircleOutlined } from '@ant-design/icons';
import { Card, Divider, Flex, Switch, Tooltip, Typography } from 'antd';

import { useAppDispatch, useAppSelector } from '@src/hooks/store';
import { showToast } from '@src/slices/apiSlice';

import { EssVisibility, getEssVisibility, updateEssVisibility } from '../../api/essSettings';

type VisibilityKey = keyof EssVisibility;

const ROWS: { key: VisibilityKey; label: string; description: string }[] = [
    {
        key: 'essPayslipsEnabled',
        label: 'Payslips',
        description:
            'Monthly payslips in ESS. Hidden until you turn it on, for example once payroll has run in Peko.',
    },
    {
        key: 'essMyPayEnabled',
        label: 'My pay',
        description:
            'Salary structure, earnings, deductions and tax details in ESS. Hidden until you turn it on.',
    },
];

// ESS Settings › "What employees see in ESS". Each switch saves as soon as it is flipped,
// like the check-in/out switch. My pay is the main switch: payslips only reach employees
// while My pay is on too, so the Payslips row says so when My pay is off.
const EssVisibilityCard = () => {
    const dispatch = useAppDispatch();
    const { id, role } = useAppSelector(state => state.reducer.auth);

    const [visibility, setVisibility] = useState<EssVisibility>({
        essMyPayEnabled: false,
        essPayslipsEnabled: false,
    });
    const [loading, setLoading] = useState(true);
    const [savingKey, setSavingKey] = useState<VisibilityKey | null>(null);

    useEffect(() => {
        (async () => {
            setLoading(true);
            const res = await getEssVisibility({ userId: id, userType: role });
            if (res) setVisibility(res);
            setLoading(false);
        })();
    }, [id, role]);

    const handleToggle = async (key: VisibilityKey, checked: boolean) => {
        setSavingKey(key);
        const next = { ...visibility, [key]: checked };
        const res = await updateEssVisibility({ userId: id, userType: role, ...next });
        if (res) {
            setVisibility(res);
            dispatch(
                showToast({
                    variant: 'success',
                    description: 'ESS visibility updated successfully',
                })
            );
        } else {
            dispatch(
                showToast({ variant: 'error', description: 'Failed to update ESS visibility' })
            );
        }
        setSavingKey(null);
    };

    const statusOf = (key: VisibilityKey) => {
        // Payslips off still lets employees see and View payslips under My pay — only the
        // PDF download is turned off.
        if (key === 'essPayslipsEnabled' && !visibility[key]) {
            return { text: 'Download disabled for employees', type: 'secondary' as const };
        }
        if (!visibility[key]) return { text: 'Hidden from employees', type: 'secondary' as const };
        if (key === 'essPayslipsEnabled' && !visibility.essMyPayEnabled) {
            return { text: 'Works only when My pay is on', type: 'warning' as const };
        }
        return { text: 'Visible to employees', type: 'success' as const };
    };

    return (
        <Card>
            <Flex align="center" gap={8}>
                <Typography.Text className="text-base font-medium">
                    What employees see in ESS
                </Typography.Text>
                <Tooltip title="My pay shows the My Pay section (payslip list, amounts and View) in ESS. Payslips also lets employees download the payslip PDF, and works only while My pay is on.">
                    <Typography.Text type="secondary">
                        <InfoCircleOutlined />
                    </Typography.Text>
                </Tooltip>
            </Flex>

            <Divider className="my-3" />

            {ROWS.map((row, index) => {
                const status = statusOf(row.key);
                return (
                    <div key={row.key}>
                        {index > 0 && <Divider className="my-3" />}
                        <Flex justify="space-between" align="center" gap={16}>
                            <Flex vertical gap={2}>
                                <Typography.Text className="text-sm font-medium">
                                    {row.label}
                                </Typography.Text>
                                <Typography.Text type="secondary" className="text-xs">
                                    {row.description}
                                </Typography.Text>
                                <Typography.Text type={status.type} className="text-xs mt-1">
                                    {status.text}
                                </Typography.Text>
                            </Flex>
                            <Switch
                                checked={visibility[row.key]}
                                loading={loading || savingKey === row.key}
                                disabled={savingKey !== null && savingKey !== row.key}
                                onChange={checked => handleToggle(row.key, checked)}
                            />
                        </Flex>
                    </div>
                );
            })}
        </Card>
    );
};

export default EssVisibilityCard;
