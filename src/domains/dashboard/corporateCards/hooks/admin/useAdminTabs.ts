import { useMemo } from 'react';

import { useAppSelector } from '@src/hooks/store';

import { hasAccountingExportPermission } from '../../../Reports/accountingExport/utils/access';
import { isAccountOwner } from '../../utils/activeRole';
import { visibleAdminTabs } from '../../utils/adminTabs';

export const useAdminTabs = () => {
    const role = useAppSelector(state => state.reducer.auth.role);
    const services = useAppSelector(state => state.reducer.services.services);

    const canExport = useMemo(
        () => isAccountOwner(role) && Boolean(services) && hasAccountingExportPermission(),
        [role, services]
    );
    const tabs = useMemo(() => visibleAdminTabs(canExport), [canExport]);

    return { tabs, canExport };
};
