import { useCallback, useState } from 'react';

import { useAppDispatch, useAppSelector } from '@src/hooks/store';
import { showToast } from '@src/slices/apiSlice';

import { refreshPostpaidSummary } from './usePostpaidSummary';
import { resubmitPostpaidApplication } from '../api/postpaidApi';
import { PostpaidApplication } from '../types';

type Props = {
    onDone?: (application: PostpaidApplication) => void;
};

const useResubmitApplication = ({ onDone }: Props = {}) => {
    const dispatch = useAppDispatch();
    const { role, id } = useAppSelector(state => state.reducer.auth);
    const [isSending, setIsSending] = useState(false);

    const resubmit = useCallback(
        async (applicationId: string) => {
            setIsSending(true);
            const application = await resubmitPostpaidApplication(
                { userType: role, userId: id },
                applicationId
            );
            setIsSending(false);
            if (!application) return false;
            dispatch(
                showToast({
                    variant: 'success',
                    description: 'Documents sent. Our team will continue the review.',
                })
            );
            onDone?.(application);
            refreshPostpaidSummary();
            return true;
        },
        [role, id, dispatch, onDone]
    );

    return { resubmit, isSending };
};

export default useResubmitApplication;
