import { useEffect, useState } from 'react';

import { DownOutlined } from '@ant-design/icons';
import { Button, Col, Dropdown, Flex, Row, Tabs, TabsProps, Typography } from 'antd';
import { useLocation, useNavigate } from 'react-router-dom';


import { useAppDispatch } from '@src/hooks/store';
import { paths } from '@src/routes/paths';

import EmployeesSalaryListTab from '../components/EmployeeSalary/EmployeesSalaryListTab';
import PayrollHistoryTab from '../components/EmployeeSalary/PayrollHistoryTab';
import BonusAndIncentiveModal from '../components/modals/BonusAndIncentiveModal';
import BonusIncentiveBulkUploadModal from '../components/modals/BonusIncentiveBulkUploadModal';
import DeductionModal from '../components/modals/DeductionModal';
import LossOfPayModal from '../components/modals/LossOfPayModal';
import OverTimeModal from '../components/modals/OverTimeModal';
import SalaryProcessingModal from '../components/modals/SalaryProcessingModal';
import { resetSalarySlice } from '../slices/payrollSalarySlice';

function EmployeesSalary() {
    const location = useLocation();
    const [activeTab, setActiveTab] = useState<string>(location.state?.activeTab ?? '1');
    const [reloadTable, setReloadTable] = useState(false);
    // Back from the Bonus & Incentives bulk upload: open on the month the payments went to.
    const returnState = location.state as { month?: number; year?: number } | null;
    const initialMonth = Number(returnState?.month) || new Date().getMonth() + 1;
    const initialYear = Number(returnState?.year) || new Date().getFullYear();
   
    const [salaryCycle, setSalaryCycle] = useState<any>();
    // eslint-disable-next-line @typescript-eslint/no-unused-vars
    const [salaryArray, setSalaryArray] = useState([]);
    const [salaryPaymentStatus, setSalaryPaymentStatus] = useState('');
    // A month before "Start your first payroll from" is shown as a preview only — nothing
    // can be added to it until payroll starts.
    const isBeforePayrollStart = !!salaryCycle?.isBeforePayrollStart;
    const disableSalaryActions = salaryPaymentStatus.toLowerCase() === 'paid' || isBeforePayrollStart;

    const handleDateChange = (month: any, year: any) => {
        setSelectedMonth(month);
        setSelectedYear(year);
    };

    const items: TabsProps['items'] = [
        {
            key: '1',
            label: 'Employees',
            children: (
                <EmployeesSalaryListTab
                    initialMonth={initialMonth}
                    initialYear={initialYear}
                    reloadTable={reloadTable}
                    onDateChange={handleDateChange}
                    handleSalaryCycle={setSalaryCycle}
                    setSalaryArray={setSalaryArray}
                    onPaymentStatusChange={setSalaryPaymentStatus}
                />
            ),
        },
        {
            key: '2',
            label: 'Payroll History',
            children: <PayrollHistoryTab />,
            disabled: false,
        },
    ];

    const [openSalaryProcessingModal, setOpenSalaryProcessingModal] = useState(false);
    const [openBonusModal, setOpenBonusModal] = useState(false);
    const [openBonusBulkModal, setOpenBonusBulkModal] = useState(false);
    const [openOvertimeModal, setOpenOvertimeModal] = useState(false);
    const [openDeductionModal, setOpenDeductionModal] = useState(false);
    const [openLossOfPayModal, setOpenLossOfPayModal] = useState(false);
    const [selectedMonth, setSelectedMonth] = useState(initialMonth);
    const [selectedYear, setSelectedYear] = useState(initialYear);
    const navigate = useNavigate();
    const dipatch = useAppDispatch();

    // const payrollPath = `${paths.payroll.index}/${paths.payroll.employeesSalary}/${paths.payroll.processSalary}`;

    useEffect(() => {
        dipatch(resetSalarySlice());
    }, [dipatch]);

    return (
        <Row>
            <Row justify="space-between" className=" w-full mt-3">
                <Col md={4}>
                    <Typography.Paragraph className=" text-neutral-700 text-xl font-medium">
                        Salary Details
                    </Typography.Paragraph>
                </Col>
                <Col>
                    <Flex gap={8}>
                        <Button
                            danger
                            type="primary"
                            onClick={() => {
                                // "Run Payroll" only calculates/generates this month's salary
                                // records (as PENDING) — it must never approve or mark them
                                // paid on its own. The Salary Profile page's own data fetch
                                // (calculateSalary) is what triggers generation on load;
                                // moving to APPROVED/PAID only ever happens from an explicit
                                // "Mark as Approved"/"Mark as Paid" action on that page.
                                navigate(paths.payroll.salaryProfile, {
                                    state: { month: Number(selectedMonth), year: selectedYear },
                                });
                            }}
                        >
                            Run Payroll
                        </Button>
                        <Button danger disabled={disableSalaryActions} onClick={() => setOpenOvertimeModal(true)}>
                            Add Overtime
                        </Button>
                        <Dropdown
                            trigger={['click']}
                            disabled={disableSalaryActions}
                            menu={{
                                items: [
                                    { key: 'one', label: 'For one employee' },
                                    { key: 'bulk', label: 'Bulk upload' },
                                ],
                                onClick: ({ key }) =>
                                    key === 'bulk' ? setOpenBonusBulkModal(true) : setOpenBonusModal(true),
                            }}
                        >
                            <Button danger disabled={disableSalaryActions}>
                                Bonus &amp; Incentives <DownOutlined />
                            </Button>
                        </Dropdown>
                        <Button danger disabled={disableSalaryActions} onClick={() => setOpenDeductionModal(true)}>
                            Add Deduction
                        </Button>
                        <Button danger disabled={disableSalaryActions} onClick={() => setOpenLossOfPayModal(true)}>
                            Loss of Pay
                        </Button>
                    </Flex>
                </Col>
            </Row>

            <Row className="w-full">
                <Col xs={24} className="md:mt-10 mt-5 w-full">
                    <Tabs activeKey={activeTab} onChange={setActiveTab} items={items} />
                </Col>
            </Row>
            {openOvertimeModal && (
                <OverTimeModal
                    open={openOvertimeModal}
                    handleCancel={() => setOpenOvertimeModal(false)}
                    reloadTable={setReloadTable}
                    year={selectedYear}
                    month={Number(selectedMonth)}
                />
            )}
            {openBonusModal && (
                <BonusAndIncentiveModal
                    open={openBonusModal}
                    handleCancel={() => setOpenBonusModal(false)}
                    reloadTable={setReloadTable}
                    year={Number(selectedYear)}
                    month={Number(selectedMonth)}
                />
            )}
            {openBonusBulkModal && (
                <BonusIncentiveBulkUploadModal
                    open={openBonusBulkModal}
                    handleCancel={() => setOpenBonusBulkModal(false)}
                    month={Number(selectedMonth)}
                    year={Number(selectedYear)}
                    onUploaded={upload => {
                        setOpenBonusBulkModal(false);
                        navigate(
                            `/${paths.payroll.index}/${paths.payroll.employeesSalary}/${paths.payroll.bonusIncentiveUpload}/${upload.id}`
                        );
                    }}
                />
            )}
            {openDeductionModal && (
                <DeductionModal
                    year={selectedYear}
                    month={Number(selectedMonth)}
                    open={openDeductionModal}
                    handleCancel={() => setOpenDeductionModal(false)}
                    reloadTable={setReloadTable}
                />
            )}
            {openLossOfPayModal && (
                <LossOfPayModal
                    year={selectedYear}
                    month={Number(selectedMonth)}
                    open={openLossOfPayModal}
                    handleCancel={() => setOpenLossOfPayModal(false)}
                    reloadTable={setReloadTable}
                />
            )}
            <SalaryProcessingModal
                open={openSalaryProcessingModal}
                handleCancel={() => setOpenSalaryProcessingModal(false)}
            />
        </Row>
    );
}

export default EmployeesSalary;
