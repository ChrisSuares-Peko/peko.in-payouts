import { useEffect, useState } from 'react';

import { useAppSelector } from '@src/hooks/store';

import { listLocationsAPI } from '../../api/locationApi';
import { REMOTE_LOCATION } from '../../utils/location';

// The company's locations for the Location dropdown ("Remote" first, then A to Z).
export function useGetLocations() {
    const { role, id } = useAppSelector(state => state.reducer.auth);
    const [locations, setLocations] = useState<string[]>([REMOTE_LOCATION]);
    const [isLoading, setIsLoading] = useState(false);

    useEffect(() => {
        let active = true;
        setIsLoading(true);
        listLocationsAPI({ userId: id, userType: role }).then(response => {
            if (!active) return;
            if (response) setLocations(response.locations);
            setIsLoading(false);
        });
        return () => {
            active = false;
        };
    }, [id, role]);

    return { locations, isLoading };
}
