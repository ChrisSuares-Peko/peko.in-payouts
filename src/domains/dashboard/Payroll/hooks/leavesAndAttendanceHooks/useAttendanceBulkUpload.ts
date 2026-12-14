import { useCallback, useState } from 'react';

import { saveAs } from 'file-saver';

import { useAppSelector } from '@src/hooks/store';

import {
    AttendanceBulkRow,
    createAttendanceBulkRows,
    getAttendanceBulkTemplate,
    uploadAttendanceBulkExcel,
    validateAttendanceBulkRows,
} from '../../api/dashBoardIndex';

// Server errors (bad template, too many rows, …) are already toasted by the ApiClient
// interceptor, so these hooks only report success/failure to their caller.

export function useAttendanceBulkTemplate() {
    const { role, id } = useAppSelector(state => state.reducer.auth);
    const [isLoading, setIsLoading] = useState(false);

    const downloadTemplate = useCallback(async () => {
        setIsLoading(true);
        const data = await getAttendanceBulkTemplate({ userId: id, userType: role });
        if (data?.buffer?.data) {
            const blob = new Blob([new Uint8Array(data.buffer.data)], {
                type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
            });
            saveAs(blob, 'AttendanceBulkUploadTemplate.xlsx');
        }
        setIsLoading(false);
    }, [id, role]);

    return { downloadTemplate, isLoading };
}

export function useAttendanceBulkUpload() {
    const { role, id } = useAppSelector(state => state.reducer.auth);
    const [isLoading, setIsLoading] = useState(false);

    const uploadFile = async (file: File) => {
        setIsLoading(true);
        const rows = await uploadAttendanceBulkExcel({ userId: id, userType: role, file });
        setIsLoading(false);
        return rows;
    };

    return { uploadFile, isLoading };
}

export function useAttendanceBulkValidate() {
    const { role, id } = useAppSelector(state => state.reducer.auth);
    const [isLoading, setIsLoading] = useState(false);

    const validateRows = async (rows: AttendanceBulkRow[]) => {
        setIsLoading(true);
        const validated = await validateAttendanceBulkRows({ userId: id, userType: role, rows });
        setIsLoading(false);
        return validated;
    };

    return { validateRows, isLoading };
}

export function useAttendanceBulkCreate() {
    const { role, id } = useAppSelector(state => state.reducer.auth);
    const [isLoading, setIsLoading] = useState(false);

    const createRows = async (rows: AttendanceBulkRow[]) => {
        setIsLoading(true);
        const response = await createAttendanceBulkRows({ userId: id, userType: role, rows });
        setIsLoading(false);
        return response;
    };

    return { createRows, isLoading };
}
