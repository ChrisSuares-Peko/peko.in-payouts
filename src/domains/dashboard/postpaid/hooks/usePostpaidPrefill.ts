import { useEffect, useState } from 'react';

import { useAppSelector } from '@src/hooks/store';

import { getAddresses } from '../../profile/api/address';
import { getCompanyInfo } from '../../profile/api/companyInfo';
import { buildPrefill } from '../utils/prefill';

const usePostpaidPrefill = (enabled: boolean) => {
    const { role, id } = useAppSelector(state => state.reducer.auth);
    const { user } = useAppSelector(state => state.reducer.user);
    const [prefill, setPrefill] = useState<Record<string, string>>({});
    const [loaded, setLoaded] = useState(false);

    useEffect(() => {
        if (!enabled) return undefined;
        let active = true;
        setLoaded(false);
        Promise.all([
            getCompanyInfo({ userType: role, userId: id }),
            getAddresses({ userType: role, userId: id }),
        ]).then(([company, addresses]) => {
            if (!active) return;
            const list = addresses ? addresses.addressDetails : [];
            const address = list.find(item => item.default === 1) ?? list[0] ?? null;
            setPrefill(
                buildPrefill({
                    companyName: user?.companyName,
                    gstNumber: company ? company.gstNumber : null,
                    panNumber: company ? company.panNumber : null,
                    address,
                })
            );
            setLoaded(true);
        });
        return () => {
            active = false;
        };
    }, [enabled, role, id, user?.companyName]);

    return { prefill, isLoading: enabled && !loaded };
};

export default usePostpaidPrefill;
