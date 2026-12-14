import { useCallback, useState } from 'react';

import { useAppDispatch } from '@src/hooks/store';
import { showToast } from '@src/slices/apiSlice';

import { failureMessage } from '../api/errors';

export const useCtrlPayMutation = () => {
    const dispatch = useAppDispatch();
    const [isSubmitting, setIsSubmitting] = useState(false);

    const run = useCallback(
        async <T>(
            action: () => Promise<T>,
            successMessage: string | ((result: T) => string)
        ): Promise<boolean> => {
            setIsSubmitting(true);
            try {
                const result = await action();
                dispatch(
                    showToast({
                        variant: 'success',
                        description:
                            typeof successMessage === 'function'
                                ? successMessage(result)
                                : successMessage,
                    })
                );
                return true;
            } catch (error) {
                const message = failureMessage(error);
                if (message) dispatch(showToast({ variant: 'error', description: message }));
                return false;
            } finally {
                setIsSubmitting(false);
            }
        },
        [dispatch]
    );

    return { run, isSubmitting };
};
