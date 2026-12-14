import { useState } from 'react';

import { useAppDispatch } from '@src/hooks/store';
import { showToast } from '@src/slices/apiSlice';

// Pay stays clickable per design; an unticked consent toasts instead of paying.
const useConsentGate = () => {
    const dispatch = useAppDispatch();
    const [consented, setConsented] = useState(false);

    const guard = (onConsented: () => void) => () => {
        if (!consented) {
            dispatch(
                showToast({ variant: 'warning', description: 'Please accept the consent to continue.' })
            );
            return;
        }
        onConsented();
    };

    return { consented, setConsented, guard };
};

export default useConsentGate;
