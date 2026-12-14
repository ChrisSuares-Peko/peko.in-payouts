import { useCallback, useState } from 'react';

import { useAppDispatch, useAppSelector } from '@src/hooks/store';
import { showToast } from '@src/slices/apiSlice';

import { cancelPostpaidApproval, decidePostpaidApproval } from '../../api/postpaid/approvals';
import { ApprovalDecision } from '../../types/postpaid/approvals';

type Props = {
    onDecided?: () => void;
};

const useApprovalDecision = ({ onDecided }: Props = {}) => {
    const dispatch = useAppDispatch();
    const { role, id } = useAppSelector(state => state.reducer.auth);
    const [isDeciding, setIsDeciding] = useState(false);

    const decide = useCallback(
        async (approvalId: string, decision: ApprovalDecision, comments?: string) => {
            setIsDeciding(true);
            const res = await decidePostpaidApproval(role, id, approvalId, decision, comments);
            setIsDeciding(false);
            if (!res) return false;
            dispatch(
                showToast({
                    variant: 'success',
                    description:
                        decision === 'approve'
                            ? `Change #${res.approvalId} approved and applied.`
                            : `Change #${res.approvalId} rejected.`,
                })
            );
            onDecided?.();
            return true;
        },
        [dispatch, role, id, onDecided]
    );

    const cancel = useCallback(
        async (approvalId: string) => {
            setIsDeciding(true);
            const res = await cancelPostpaidApproval(role, id, approvalId);
            setIsDeciding(false);
            if (!res) return false;
            dispatch(
                showToast({
                    variant: 'success',
                    description: `Request #${res.approvalId} cancelled.`,
                })
            );
            onDecided?.();
            return true;
        },
        [dispatch, role, id, onDecided]
    );

    return { decide, cancel, isDeciding };
};

export default useApprovalDecision;
