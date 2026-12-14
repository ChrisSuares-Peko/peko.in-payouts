import { useEffect, useState } from 'react';

import { UdyamStateCode, getUdyamStatesApi } from '../apis/udyam';

export default function useUdyamStates(userId: string | number, role: string) {
    const [states, setStates] = useState<UdyamStateCode[]>([]);

    useEffect(() => {
        let isActive = true;
        getUdyamStatesApi(userId, role).then((result) => {
            if (isActive) setStates(result);
        });
        return () => {
            isActive = false;
        };
    }, [userId, role]);

    return states;
}
