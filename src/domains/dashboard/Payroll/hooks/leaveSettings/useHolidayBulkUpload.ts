import { useState } from 'react';

import { saveAs } from 'file-saver';

import { useAppSelector } from '@src/hooks/store';

import {
    getPublicHolidayTemplate,
    HolidayBulkRow,
    importPublicHolidays,
    reviewPublicHolidayFile,
    reviewPublicHolidayRows,
} from '../../api/publicHolidays';

// Public holidays › Bulk upload: template, checking a file, re-checking after an edit, import.
// Same flow as the employee / attendance bulk uploads. Server errors are toasted by ApiClient.
export function useHolidayBulkUpload() {
    const { id, role } = useAppSelector(state => state.reducer.auth);
    const user = { userId: id, userType: role };
    const [templateLoading, setTemplateLoading] = useState(false);
    const [checking, setChecking] = useState(false);
    const [importing, setImporting] = useState(false);

    const downloadTemplate = async () => {
        setTemplateLoading(true);
        const res = await getPublicHolidayTemplate(user);
        if (res && res.buffer?.data) {
            const blob = new Blob([new Uint8Array(res.buffer.data)], {
                type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
            });
            saveAs(blob, 'PublicHolidaysTemplate.xlsx');
        }
        setTemplateLoading(false);
    };

    const reviewFile = async (file: File) => {
        setChecking(true);
        const res = await reviewPublicHolidayFile({ ...user, file });
        setChecking(false);
        return res;
    };

    const reviewRows = async (rows: HolidayBulkRow[]) => {
        setChecking(true);
        const res = await reviewPublicHolidayRows({ ...user, rows });
        setChecking(false);
        return res;
    };

    const importRows = async (rows: HolidayBulkRow[]) => {
        setImporting(true);
        const res = await importPublicHolidays({ ...user, rows });
        setImporting(false);
        return res;
    };

    return {
        downloadTemplate,
        reviewFile,
        reviewRows,
        importRows,
        templateLoading,
        checking,
        importing,
    };
}
