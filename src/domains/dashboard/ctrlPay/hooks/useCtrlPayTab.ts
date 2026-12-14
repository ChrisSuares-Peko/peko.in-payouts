import { useCallback } from 'react';

import { useSearchParams } from 'react-router-dom';

import { CtrlPayTab } from '../types';

export const useCtrlPayTab = (available: CtrlPayTab[]): [CtrlPayTab, (tab: CtrlPayTab) => void] => {
    const [searchParams, setSearchParams] = useSearchParams();
    const requested = searchParams.get('tab');
    const activeTab = available.find(tab => tab === requested) ?? 'dashboard';

    const setActiveTab = useCallback(
        (tab: CtrlPayTab) => setSearchParams(tab === 'dashboard' ? {} : { tab }),
        [setSearchParams]
    );

    return [activeTab, setActiveTab];
};
