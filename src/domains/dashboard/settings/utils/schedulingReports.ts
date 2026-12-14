import { paths } from '@routes/paths';
import { checkSubServiceAccessCorporate } from '@utils/checkAccess';

export const SCHEDULING_REPORTS_TAB_KEY = '8';
export const SCHEDULING_REPORTS_TAB_SLUG = 'scheduling-reports';
export const SCHEDULING_REPORTS_LABEL = 'Scheduling Reports';
export const SCHEDULING_REPORTS_ACCESS = { category: 'Settings', label: SCHEDULING_REPORTS_LABEL };

export const schedulingReportsPath = () =>
    `${paths.dashboard.settings}?activeTab=${SCHEDULING_REPORTS_TAB_SLUG}`;

export const canUseSchedulingReports = () =>
    checkSubServiceAccessCorporate(
        SCHEDULING_REPORTS_ACCESS.category,
        SCHEDULING_REPORTS_ACCESS.label
    );
