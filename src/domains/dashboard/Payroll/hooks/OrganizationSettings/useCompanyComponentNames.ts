import { useEffect, useState } from 'react';

import { useAppSelector } from '@src/hooks/store';

import { getCurrentSalaryComponent, getDeductionComponent } from '../../api/organizationSettings';
import { ExistingComponentName } from '../../utils/orgSettings/componentNameRules';

// The company's earning and deduction names, so Add/Edit Earning and Add/Edit Deduction can
// refuse a duplicate or alias across both lists before calling the API. Loaded when the
// modal opens, so it reflects rows added or deleted since the page loaded.
export function useCompanyComponentNames() {
    const { role, id } = useAppSelector(state => state.reducer.auth);
    const [earnings, setEarnings] = useState<ExistingComponentName[]>([]);
    const [deductions, setDeductions] = useState<ExistingComponentName[]>([]);

    useEffect(() => {
        let active = true;
        (async () => {
            const [earningData, deductionData] = await Promise.all([
                getCurrentSalaryComponent({ userId: id, userType: role }),
                getDeductionComponent({
                    userId: id,
                    userType: role,
                    page: 1,
                    limit: 100,
                    searchText: '',
                    includePf: false,
                }),
            ]);
            if (!active) return;
            if (earningData) {
                setEarnings(
                    (earningData.componentData || []).map((c: any) => ({
                        id: c.id,
                        name: c.componentName,
                    }))
                );
            }
            if (deductionData) {
                setDeductions(
                    (deductionData.componentData || []).map((c: any) => ({
                        id: c.id,
                        name: c.deductionName,
                    }))
                );
            }
        })();
        return () => {
            active = false;
        };
    }, [id, role]);

    return { earnings, deductions };
}
