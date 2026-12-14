import { useState, useEffect } from 'react';

import { useAppSelector } from '@src/hooks/store';
import { formatNumberWithLocalString, roundMoney } from '@utils/priceFormat';

import { employeeSalaryListing } from '../../../api/employeeSalaryApi/employeeSalary';
import {
    employeeSalaryListingResponse,
    salarytableType,
} from '../../../types/salaryProfileTypes/employeeSalaryTable';
import { salaryRowGross } from '../../../utils/salaryTable/notPaid';
import { tdsZeroReason } from '../../../utils/salaryTable/tdsZeroReason';

export const useGetEmployeeSalaryApi = (
    searchText: string,
    sort: string,
    page: number,
    limit: number,
    filter: string,
    year: number | string,
    month: number | string,
    reloadTable: boolean
) => {
    const { role, id } = useAppSelector(state => state.reducer.auth);
    const [employeeRows, setEmployeeRows] = useState<salarytableType[]>([]);
    const [isLoading, setIsLoading] = useState(true);
    const [count, setCount] = useState<number>();
    const [salaryCycle, setSalaryCycle] = useState<any>(null);
    const [salaryArray, setSalaryArray] = useState<any>(null);

    useEffect(() => {
        let cancelled = false;

        const fetchData = async () => {
            setIsLoading(true);
            const data: employeeSalaryListingResponse | false = await employeeSalaryListing({
                userId: id,
                userType: role,
                year,
                month,
                searchText,
                sort,
                page,
                limit,
                filter,
            });

            if (cancelled) return;

            if (data) {
                const arr = data?.rows?.map(item => {
                    // Gross Income is the full-month structure plus one-time pay; Not paid
                    // (Loss of Pay, days before joining / after leaving) comes off it.
                    const { grossIncome, notPaidAmount, notPaidReasons } = salaryRowGross(
                        item as Parameters<typeof salaryRowGross>[0]
                    );
                    // Called out separately (not folded into grossIncome above) so the Gross
                    // Income column can note it wasn't part of the employee's recurring
                    // monthly pay. Arrears included alongside bonus/incentive/overtime since
                    // it's the same kind of one-off, this-month-only payment.
                    const oneTimeAmount =
                        Number(item?.totalBonus || 0) +
                        Number(item?.totalIncentive || 0) +
                        Number(item?.totalOvertime || 0) +
                        Number(item?.totalArrears || 0);
                    const tds = Number(item?.salaryInformation?.tdsAmount || 0);
                    // Statutory (PF/ESI/PT/LWF) + leave deductions only — TDS gets its own
                    // column now instead of being bundled in here.
                    // One-time recoveries (Add Deduction) count too — they come off net pay.
                    const totalDeductionsExclTds =
                        Number(item?.salaryInformation?.deductionAmount || 0) +
                        Number(item?.salaryInformation?.leavesAmount || 0) +
                        Number(item?.totalOtherDeduction || 0);
                    // Gross Income − Not paid − Total Deductions; TDS comes off this for Net
                    // Salary (after tax), which is the saved totalPayable.
                    const netSalaryBeforeTax = roundMoney(grossIncome - notPaidAmount - totalDeductionsExclTds);

                    return {
                        id: item.id,
                        name: item.employee?.personalInformation?.fullName ?? 'N/A',
                        employeeId: item.employee?.employeeInformation?.employeeId ?? 'N/A',
                        role: item.employee?.employeeInformation?.designation ?? 'N/A',
                        basicSalary: `₹ ${formatNumberWithLocalString(item?.salaryInformation?.basicPay || 0)}`,
                        monthlySalary: `₹ ${formatNumberWithLocalString(grossIncome)}`,
                        oneTimeAmount,
                        notPaidAmount,
                        notPaidReasons,
                        others: `₹ ${formatNumberWithLocalString(item?.others || 0)}`,
                        totalPayable: `₹ ${formatNumberWithLocalString(item?.totalPayable || 0)}`,
                        totalDeduction: `₹ ${formatNumberWithLocalString(totalDeductionsExclTds)}`,
                        tds: `₹ ${formatNumberWithLocalString(tds)}`,
                        tdsZeroReason: tdsZeroReason(item?.salaryInformation),
                        netSalaryBeforeTax: `₹ ${formatNumberWithLocalString(netSalaryBeforeTax)}`,
                        status: item.paymentStatus ?? 'N/A',
                        action: '',
                        email: item.employee?.personalInformation?.email ?? 'N/A',
                        image: item.employee?.profileImage ?? '',
                        department: item.department?.departmentName ?? 'N/A',
                        salaryId: item.id,
                        eId: item.employee?.id ?? '',
                        employeeStatus: item.employee?.employeeInformation?.employeeStatus ?? 'N/A',
                        lastWorkingDay: item.employee?.offBoardingInformation?.lastWorkingDay ?? undefined,
                    };
                });

                setCount(data.count);
                setEmployeeRows(arr ?? []);
                setIsLoading(false);
                setSalaryCycle(data.salaryCycle ?? null);

                const salary = data?.rows?.map(item => ({
                    id: item.id,
                    name: item.employee?.personalInformation?.fullName ?? 'N/A',
                    employeeId: item.employee?.employeeInformation?.employeeId ?? 'N/A',
                    role: item.employee?.employeeInformation?.designation ?? 'N/A',
                    totalBonus: item.totalBonus ?? '',
                    totalDeduction: Number(
                        Number(item?.salaryInformation?.deductionAmount || 0) +
                        Number(item?.salaryInformation?.leavesAmount || 0) +
                        Number(item?.salaryInformation?.tdsAmount || 0)).toFixed(2),
                    totalIncentive: item.totalIncentive ?? '',
                    totalOvertime: item.totalOvertime ?? '',
                    totalPayable: item.totalPayable ?? '',
                    monthlySalary: Number(item.monthlySalary) ?? 0,
                    totalSalary: `₹ ${item?.totalPayable || 0}`,
                }));
                setSalaryArray(salary);
            } else {
                setEmployeeRows([]);
                setCount(0);
                setIsLoading(false);
                setSalaryCycle(null);
                setSalaryArray(null);
            }
        };

        fetchData();

        return () => { cancelled = true; };
        // reloadTable is toggled by Add Deduction / Overtime / Incentives / Loss of Pay on
        // Salary Details — the list must fetch again so the changed row shows its new totals.
    },[id, role, year, month, searchText, sort, page, limit, filter, reloadTable]);

    return {
        tableDatas: employeeRows,
        orderCount: count,
        tableLoading: isLoading,
        salaryCycle,
        salaryArray,
    };
};
