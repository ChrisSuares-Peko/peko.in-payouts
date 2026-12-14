import { useCallback, useState } from 'react';

import { useAppDispatch, useAppSelector } from '@src/hooks/store';
import { showToast } from '@src/slices/apiSlice';

import { updatePostpaidSettings } from '../../api/postpaid/settings';
import { PostpaidSettingsFormValues } from '../../types/postpaid/settings';
import { toSettingsPayload } from '../../utils/postpaid/settingsForm';

type Props = {
    onSaved?: (approvalId: string) => void;
};

const useUpdatePostpaidSettings = ({ onSaved }: Props = {}) => {
    const dispatch = useAppDispatch();
    const { role, id } = useAppSelector(state => state.reducer.auth);
    const [isSaving, setIsSaving] = useState(false);

    const saveSettings = useCallback(
        async (values: PostpaidSettingsFormValues) => {
            setIsSaving(true);
            const res = await updatePostpaidSettings(role, id, toSettingsPayload(values));
            setIsSaving(false);
            if (!res) return false;
            dispatch(
                showToast({
                    variant: 'success',
                    description: `Settings change #${res.approvalId} sent for approval. Another admin has to approve it.`,
                })
            );
            onSaved?.(res.approvalId);
            return true;
        },
        [dispatch, role, id, onSaved]
    );

    return { saveSettings, isSaving };
};

export default useUpdatePostpaidSettings;
