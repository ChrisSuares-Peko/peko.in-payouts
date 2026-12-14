import { useEffect, useState } from 'react';

import { useAppSelector } from '@src/hooks/store';

import { getPostpaidApprovals } from '../../api/postpaid/approvals';
import { PostpaidApprovalRow } from '../../types/postpaid/approvals';

const usePendingSettingsChange = (pendingApprovalId: string | null) => {
    const { role, id } = useAppSelector(state => state.reducer.auth);
    const [row, setRow] = useState<PostpaidApprovalRow | null>(null);

    useEffect(() => {
        if (!pendingApprovalId) {
            setRow(null);
            return undefined;
        }
        let active = true;
        getPostpaidApprovals({
            userType: role,
            userId: id,
            status: 'pending',
            type: 'settings',
            page: 1,
            itemsPerPage: 5,
        }).then(res => {
            if (!active) return;
            setRow(res ? (res.data.find(item => item.id === pendingApprovalId) ?? null) : null);
        });
        return () => {
            active = false;
        };
    }, [role, id, pendingApprovalId]);

    return row;
};

export default usePendingSettingsChange;
