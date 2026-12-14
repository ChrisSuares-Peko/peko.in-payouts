import { useCallback, useState } from 'react';

import { useAppDispatch, useAppSelector } from '@src/hooks/store';
import { showToast } from '@src/slices/apiSlice';

import { getVehicleChallans } from '../api/index';
import { Challan } from '../types/index';

// Fetches challans for one vehicle (Bill Payments flow), with mock fallback
// until the Droom BE endpoint is live.
export default function useVehicleChallans() {
    const dispatch = useAppDispatch();
    const { role, id } = useAppSelector(state => state.reducer.auth);
    const [challans, setChallans] = useState<Challan[]>([]);
    const [isLoading, setIsLoading] = useState(false);

    const fetchForVehicle = useCallback(
        async (vehicleNumber: string) => {
            setIsLoading(true);
            const data = await getVehicleChallans({
                userId: id,
                userType: role,
                vehicleNumber,
            });
            // Always show real data only — array on success, empty on failure/unexpected shape.
            // (No mock fallback: never surface fake, payable challans.)
            const result: Challan[] = Array.isArray(data) ? data : [];
            // false = request failed and the interceptor already toasted the error.
            if (Array.isArray(data) && data.length === 0) {
                dispatch(
                    showToast({ description: 'No challans found for this vehicle.', variant: 'info' })
                );
            }
            setChallans(result);
            setIsLoading(false);
            return result;
        },
        [dispatch, id, role]
    );

    return { challans, isLoading, fetchForVehicle };
}
