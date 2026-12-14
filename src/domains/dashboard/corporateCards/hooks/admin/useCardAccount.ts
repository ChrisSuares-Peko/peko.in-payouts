import { useCallback, useState } from 'react';

import { UserPayload } from '@customtypes/general';
import { useAppDispatch } from '@src/hooks/store';
import { showToast } from '@src/slices/apiSlice';

import { setCardAccount } from '../../../Reports/accountingExport/api/accountingExport';
import { CardAccountPayload, ProviderSlug } from '../../../Reports/accountingExport/types';

interface Options {
    payload: UserPayload;
    slug: ProviderSlug | null;
    onSaved: () => Promise<unknown>;
}

export const useCardAccount = ({ payload, slug, onSaved }: Options) => {
    const dispatch = useAppDispatch();
    const [saving, setSaving] = useState(false);

    const save = useCallback(
        async (selection: CardAccountPayload) => {
            if (!slug) return false;
            setSaving(true);
            try {
                const data = await setCardAccount(payload, slug, selection);
                if (!data) return false;
                dispatch(
                    showToast({
                        variant: 'success',
                        description: 'Corporate card account ready in Zoho Books',
                    })
                );
                await onSaved();
                return true;
            } finally {
                setSaving(false);
            }
        },
        [payload, slug, onSaved, dispatch]
    );

    return { saving, save };
};
