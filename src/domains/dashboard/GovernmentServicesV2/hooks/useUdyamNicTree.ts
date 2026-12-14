import { useEffect, useState } from 'react';

import { getUdyamNicTreeApi } from '../apis/udyam';
import { NicTree } from '../utils/nicCatalogue';

export default function useUdyamNicTree(userId: string | number, role: string) {
    const [tree, setTree] = useState<NicTree | null>(null);
    const [isLoading, setIsLoading] = useState(true);

    useEffect(() => {
        let isActive = true;
        getUdyamNicTreeApi(userId, role).then((result) => {
            if (!isActive) return;
            setTree(result);
            setIsLoading(false);
        });
        return () => {
            isActive = false;
        };
    }, [userId, role]);

    return { tree, isLoading };
}
