import { useCallback, useState } from 'react';

import {
    FormDocumentDefinition,
    UploadedFile,
    UploadedFilePayload,
} from '@components/molecular/postpaidForm/types';
import { useAppDispatch, useAppSelector } from '@src/hooks/store';
import { showToast } from '@src/slices/apiSlice';

import { refreshPostpaidSummary } from './usePostpaidSummary';
import { deletePostpaidDocument, uploadPostpaidDocument } from '../api/postpaidApi';
import { ApplicationDocument } from '../types';

type Props = {
    applicationId: string | null;
    onChanged?: () => void;
};

const useApplicationDocuments = ({ applicationId, onChanged }: Props) => {
    const dispatch = useAppDispatch();
    const { role, id } = useAppSelector(state => state.reducer.auth);
    const [busy, setBusy] = useState<Record<string, boolean>>({});

    const setSlotBusy = (documentType: string, value: boolean) =>
        setBusy(current => ({ ...current, [documentType]: value }));

    const upload = useCallback(
        async (
            document: FormDocumentDefinition,
            file: UploadedFilePayload
        ): Promise<ApplicationDocument | false> => {
            if (!applicationId) return false;
            setSlotBusy(document.documentType, true);
            const saved = await uploadPostpaidDocument(
                { userType: role, userId: id },
                applicationId,
                document.documentType,
                file
            );
            setSlotBusy(document.documentType, false);
            if (saved) {
                dispatch(showToast({ variant: 'success', description: `${file.name} uploaded.` }));
                onChanged?.();
                refreshPostpaidSummary();
            }
            return saved;
        },
        [applicationId, role, id, dispatch, onChanged]
    );

    const remove = useCallback(
        async (document: FormDocumentDefinition, file: UploadedFile) => {
            if (!applicationId) return false;
            setSlotBusy(document.documentType, true);
            const removed = await deletePostpaidDocument(
                { userType: role, userId: id },
                applicationId,
                file.id
            );
            setSlotBusy(document.documentType, false);
            if (removed) {
                onChanged?.();
                refreshPostpaidSummary();
            }
            return removed;
        },
        [applicationId, role, id, onChanged]
    );

    return { upload, remove, busy };
};

export default useApplicationDocuments;
