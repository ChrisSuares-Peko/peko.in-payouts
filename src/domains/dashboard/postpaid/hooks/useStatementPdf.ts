import { useCallback, useState } from 'react';

import { saveAs } from 'file-saver';

import { useAppSelector } from '@src/hooks/store';

import { downloadPostpaidStatementPdf } from '../api/postpaidApi';

const useStatementPdf = (billMonth: string) => {
    const { role, id } = useAppSelector(state => state.reducer.auth);
    const [isDownloading, setIsDownloading] = useState(false);

    const download = useCallback(async () => {
        setIsDownloading(true);
        const blob = await downloadPostpaidStatementPdf({ userType: role, userId: id }, billMonth);
        setIsDownloading(false);
        if (blob) saveAs(blob, `Peko Postpaid statement ${billMonth}.pdf`);
    }, [billMonth, id, role]);

    return { download, isDownloading };
};

export default useStatementPdf;
