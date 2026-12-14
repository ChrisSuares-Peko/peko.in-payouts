import { useEffect } from 'react';

// The EPF establishment switch is shown in two places — Compliance Settings > EPF and the
// EPF row in Salary Components > Deductions. HR Settings keeps visited tabs mounted, so each
// screen would otherwise keep the value it fetched first. Whichever screen changes it
// announces the change; the other refetches.
const EPF_STATUS_CHANGED = 'payroll:epf-status-changed';

export type EpfStatusSource = 'compliance-settings' | 'salary-components';

export const announceEpfStatusChanged = (source: EpfStatusSource) => {
    window.dispatchEvent(new CustomEvent(EPF_STATUS_CHANGED, { detail: { source } }));
};

export const useOnEpfStatusChanged = (source: EpfStatusSource, onChange: () => void) => {
    useEffect(() => {
        const handler = (event: Event) => {
            if ((event as CustomEvent).detail?.source !== source) onChange();
        };
        window.addEventListener(EPF_STATUS_CHANGED, handler);
        return () => window.removeEventListener(EPF_STATUS_CHANGED, handler);
    }, [source, onChange]);
};
