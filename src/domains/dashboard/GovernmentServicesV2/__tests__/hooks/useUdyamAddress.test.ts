import { act, renderHook } from '@testing-library/react';
import { beforeEach, describe, expect, it, Mock, vi } from 'vitest';

import { locationLookupApi } from '../../apis';
import { UdyamStateCode } from '../../apis/udyam';
import useUdyamAddress from '../../hooks/useUdyamAddress';
import { UdyamValues } from '../../types';
import { EMPTY_UDYAM_VALUES } from '../../utils/udyamForm';

const STATES: UdyamStateCode[] = [
    {
        state_code: '33',
        state_name: 'TAMIL NADU',
        districts: [
            { district_code: '603', district_name: 'CHENNAI' },
            { district_code: '604', district_name: 'MADURAI' },
        ],
    },
    { state_code: '29', state_name: 'KARNATAKA', districts: [{ district_code: '572', district_name: 'BENGALURU URBAN' }] },
];
const NO_STATES: UdyamStateCode[] = [];
let mockStates = STATES;

vi.mock('../../hooks/useUdyamStates', () => ({
    default: () => mockStates,
}));

vi.mock('../../apis', () => ({
    locationLookupApi: vi.fn(),
}));

const setFieldValue = vi.fn();

const withAddresses = (business: Partial<UdyamValues['businessAddress']>, unit: Partial<UdyamValues['unitAddress']> = {}): UdyamValues => ({
    ...EMPTY_UDYAM_VALUES,
    businessAddress: { ...EMPTY_UDYAM_VALUES.businessAddress, ...business },
    unitAddress: { ...EMPTY_UDYAM_VALUES.unitAddress, ...unit },
});

const setup = (values: UdyamValues) => renderHook(() => useUdyamAddress({ values, setFieldValue, userId: 1, role: 'corporate' }));

describe('useUdyamAddress', () => {
    beforeEach(() => {
        vi.clearAllMocks();
        mockStates = STATES;
    });

    it('builds state options and district options per address', () => {
        const { result } = setup(withAddresses({ state: 'TAMIL NADU' }, { state: 'KARNATAKA' }));

        expect(result.current.stateOptions.map((o) => o.value)).toEqual(['TAMIL NADU', 'KARNATAKA']);
        expect(result.current.businessDistricts.map((o) => o.value)).toEqual(['CHENNAI', 'MADURAI']);
        expect(result.current.unitDistricts.map((o) => o.value)).toEqual(['BENGALURU URBAN']);
    });

    describe('saved names', () => {
        it('snaps older spellings onto the list names', () => {
            setup(withAddresses({ state: 'Tamil Nadu', district: 'Chennai' }));

            expect(setFieldValue).toHaveBeenCalledWith('businessAddress.state', 'TAMIL NADU');
            expect(setFieldValue).toHaveBeenCalledWith('businessAddress.district', 'CHENNAI');
        });

        it('clears a state or district that is not on the list', () => {
            setup(withAddresses({ state: 'TAMIL NADU', district: 'Mysuru' }, { state: 'Atlantis', district: 'X' }));

            expect(setFieldValue).toHaveBeenCalledWith('businessAddress.district', '');
            expect(setFieldValue).toHaveBeenCalledWith('unitAddress.state', '');
            expect(setFieldValue).toHaveBeenCalledWith('unitAddress.district', '');
            expect(setFieldValue).not.toHaveBeenCalledWith('businessAddress.state', expect.anything());
        });

        it('does nothing once names already match, for blank states, or before the list loads', () => {
            setup(withAddresses({ state: 'TAMIL NADU', district: 'CHENNAI' }));
            mockStates = NO_STATES;
            setup(withAddresses({ state: 'Tamil Nadu' }));

            expect(setFieldValue).not.toHaveBeenCalled();
        });
    });

    it('clears the district when the state changes', () => {
        setup(withAddresses({})).result.current.handleStateChange('unitAddress')();
        expect(setFieldValue).toHaveBeenCalledWith('unitAddress.district', '');
    });

    describe('pincode lookup', () => {
        it('ignores an incomplete or invalid pincode', async () => {
            const { result } = setup(withAddresses({}));

            await act(() => result.current.handlePincodeChange('businessAddress')('60002'));
            await act(() => result.current.handlePincodeChange('businessAddress')('060020'));

            expect(locationLookupApi).not.toHaveBeenCalled();
        });

        it('fills city, state and district from the lookup', async () => {
            (locationLookupApi as Mock).mockResolvedValue({ city: 'Chennai', state: 'Tamil Nadu', district: 'chennai' });
            const { result } = setup(withAddresses({}));

            await act(() => result.current.handlePincodeChange('businessAddress')('600020'));

            expect(locationLookupApi).toHaveBeenCalledWith(1, 'corporate', '600020');
            expect(setFieldValue).toHaveBeenCalledWith('businessAddress.city', 'Chennai');
            expect(setFieldValue).toHaveBeenCalledWith('businessAddress.state', 'TAMIL NADU');
            expect(setFieldValue).toHaveBeenCalledWith('businessAddress.district', 'CHENNAI');
            expect(result.current.lookingUpPin).toBeNull();
        });

        it('blanks the district when the looked-up one is not listed', async () => {
            (locationLookupApi as Mock).mockResolvedValue({ city: '', state: 'Karnataka', district: 'Mysuru' });
            const { result } = setup(withAddresses({}));

            await act(() => result.current.handlePincodeChange('unitAddress')('570001'));

            expect(setFieldValue).not.toHaveBeenCalledWith('unitAddress.city', expect.anything());
            expect(setFieldValue).toHaveBeenCalledWith('unitAddress.state', 'KARNATAKA');
            expect(setFieldValue).toHaveBeenCalledWith('unitAddress.district', '');
        });

        it('keeps only the city when the state is not listed', async () => {
            (locationLookupApi as Mock).mockResolvedValue({ city: 'Kochi', state: 'Kerala', district: 'Ernakulam' });
            const { result } = setup(withAddresses({}));

            await act(() => result.current.handlePincodeChange('businessAddress')('682001'));

            expect(setFieldValue).toHaveBeenCalledTimes(1);
            expect(setFieldValue).toHaveBeenCalledWith('businessAddress.city', 'Kochi');
        });

        it('changes nothing when the lookup fails', async () => {
            (locationLookupApi as Mock).mockResolvedValue(null);
            const { result } = setup(withAddresses({}));

            await act(() => result.current.handlePincodeChange('businessAddress')('600020'));

            expect(setFieldValue).not.toHaveBeenCalled();
            expect(result.current.lookingUpPin).toBeNull();
        });
    });
});
