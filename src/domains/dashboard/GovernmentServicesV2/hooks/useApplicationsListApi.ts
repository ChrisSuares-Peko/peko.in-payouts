import { useEffect, useState } from 'react';

import { useAppSelector } from '@src/hooks/store';

import { GovernmentServiceApplicationV2Item, getAllGovernmentServiceApplicationsV2Api } from '../apis';

const PAGE_SIZE = 20;

// Backs the "My Applications" list page — Gov Services V2 applications, not the old fixed-catalog ones useMyApplicationsApi covers.
// The backend paginates (default limit 20) even though it was previously called with no page/limit
// at all, which silently capped the list to its first 20 rows regardless of how many existed.
export default function useApplicationsListApi() {
    const { role, id: userId } = useAppSelector((state) => state.reducer.auth);
    const [applications, setApplications] = useState<GovernmentServiceApplicationV2Item[]>([]);
    const [isLoading, setIsLoading] = useState(true);
    const [page, setPage] = useState(1);
    const [total, setTotal] = useState(0);

    useEffect(() => {
        setIsLoading(true);
        getAllGovernmentServiceApplicationsV2Api(userId, role, { page, limit: PAGE_SIZE }).then((data) => {
            setApplications(data.applications);
            setTotal(data.total);
            setIsLoading(false);
        });
    }, [userId, role, page]);

    return { applications, isLoading, page, setPage, total, pageSize: PAGE_SIZE };
}
