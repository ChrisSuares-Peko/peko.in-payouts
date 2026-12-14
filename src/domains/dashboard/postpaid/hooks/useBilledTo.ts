import { useEffect, useState } from 'react';

import { useAppSelector } from '@src/hooks/store';

import { getAddresses } from '../../profile/api/address';
import { getCompanyInfo } from '../../profile/api/companyInfo';

export type BilledTo = {
    name: string;
    addressLines: string[];
    gstin: string | null;
};

const clean = (value: unknown) => (typeof value === 'string' ? value.trim() : '');

const useBilledTo = (fallbackName?: string | null) => {
    const { role, id } = useAppSelector(state => state.reducer.auth);
    const { user } = useAppSelector(state => state.reducer.user);
    const [billedTo, setBilledTo] = useState<BilledTo>({
        name: user?.companyName || fallbackName || '',
        addressLines: [],
        gstin: null,
    });
    const [isLoading, setIsLoading] = useState(true);

    useEffect(() => {
        let active = true;
        Promise.all([
            getCompanyInfo({ userType: role, userId: id }),
            getAddresses({ userType: role, userId: id }),
        ]).then(([company, addresses]) => {
            if (!active) return;
            const list = addresses ? addresses.addressDetails : [];
            const address = list.find(item => item.default === 1) ?? list[0] ?? null;
            const line = address
                ? [clean(address.addressLine1), clean(address.addressLine2)]
                      .filter(Boolean)
                      .join(', ')
                : '';
            const cityLine = address
                ? [clean(address.city), clean(address.state), clean(address.pincode)]
                      .filter(Boolean)
                      .join(', ')
                : '';
            setBilledTo({
                name: user?.companyName || fallbackName || '',
                addressLines: [line, cityLine].filter(Boolean),
                gstin: company ? clean(company.gstNumber) || null : null,
            });
            setIsLoading(false);
        });
        return () => {
            active = false;
        };
    }, [role, id, user?.companyName, fallbackName]);

    return { billedTo, isLoading };
};

export default useBilledTo;
