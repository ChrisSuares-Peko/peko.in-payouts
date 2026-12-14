import { useEffect, useMemo, useState } from 'react';

import useUdyamStates from './useUdyamStates';
import { locationLookupApi } from '../apis';
import { UdyamValues } from '../types';
import { districtOptionsFor, findUdyamDistrict, findUdyamState, stateOptionsFrom } from '../utils/udyamStates';

type AddressPrefix = 'businessAddress' | 'unitAddress';

interface UseUdyamAddressParams {
    values: UdyamValues;
    setFieldValue: (field: string, value: unknown) => void;
    userId: number;
    role: string;
}

// Form 2's State / District dropdowns, fed by IndiaFilings' state_codes list so the stored names
// are the ones the filing maps to MCA codes, plus the pincode autofill.
export default function useUdyamAddress({ values, setFieldValue, userId, role }: UseUdyamAddressParams) {
    const states = useUdyamStates(userId, role);
    const [lookingUpPin, setLookingUpPin] = useState<AddressPrefix | null>(null);

    const stateOptions = useMemo(() => stateOptionsFrom(states), [states]);
    const businessDistricts = useMemo(
        () => districtOptionsFor(states, values.businessAddress.state),
        [states, values.businessAddress.state]
    );
    const unitDistricts = useMemo(() => districtOptionsFor(states, values.unitAddress.state), [states, values.unitAddress.state]);

    const { businessAddress, unitAddress } = values;

    // Snaps a saved name onto the list's spelling (older drafts used our own state list), or clears it
    // when it isn't on the list. A no-op once the names already match.
    useEffect(() => {
        if (!states.length) return;
        const addresses = { businessAddress, unitAddress };
        (['businessAddress', 'unitAddress'] as const).forEach((prefix) => {
            const address = addresses[prefix];
            if (!address.state) return;
            const stateName = findUdyamState(states, address.state)?.state_name ?? '';
            if (stateName !== address.state) setFieldValue(`${prefix}.state`, stateName);
            const districtName = address.district
                ? (findUdyamDistrict(states, stateName, address.district)?.district_name ?? '')
                : '';
            if (districtName !== address.district) setFieldValue(`${prefix}.district`, districtName);
        });
    }, [states, businessAddress, unitAddress, setFieldValue]);

    const handleStateChange = (prefix: AddressPrefix) => () => setFieldValue(`${prefix}.district`, '');

    // Not in the UDYAM document; added because nine address fields twice over is a lot to type.
    const handlePincodeChange = (prefix: AddressPrefix) => async (value: string) => {
        if (!/^[1-9]\d{5}$/.test(value)) return;
        setLookingUpPin(prefix);
        const location = await locationLookupApi(userId, role, value);
        setLookingUpPin(null);
        if (!location) return;

        if (location.city) setFieldValue(`${prefix}.city`, location.city);
        const state = findUdyamState(states, location.state);
        if (!state) return;
        setFieldValue(`${prefix}.state`, state.state_name);
        const district = findUdyamDistrict(states, state.state_name, location.district);
        setFieldValue(`${prefix}.district`, district?.district_name ?? '');
    };

    return { stateOptions, businessDistricts, unitDistricts, handleStateChange, handlePincodeChange, lookingUpPin };
}
