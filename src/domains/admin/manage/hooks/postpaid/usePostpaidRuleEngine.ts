import { useCallback, useEffect, useState } from 'react';

import { useAppSelector } from '@src/hooks/store';

import { getRuleEngine } from '../../api/postpaid/ruleEngines';
import { RuleEngineDetail } from '../../types/postpaid/ruleEngines';

const usePostpaidRuleEngine = (ruleEngineId: string | null) => {
    const { role, id } = useAppSelector(state => state.reducer.auth);
    const [isLoading, setIsLoading] = useState(false);
    const [loadFailed, setLoadFailed] = useState(false);
    const [detail, setDetail] = useState<RuleEngineDetail | null>(null);
    const [pendingApprovalId, setPendingApprovalId] = useState<string | null>(null);

    const getData = useCallback(async () => {
        if (!ruleEngineId) {
            setDetail(null);
            setPendingApprovalId(null);
            return;
        }
        setIsLoading(true);
        const res = await getRuleEngine(role, id, ruleEngineId);
        if (res) {
            setDetail(res.ruleEngine);
            setPendingApprovalId(res.pendingApprovalId);
            setLoadFailed(false);
        } else {
            setDetail(null);
            setLoadFailed(true);
        }
        setIsLoading(false);
    }, [role, id, ruleEngineId]);

    useEffect(() => {
        getData();
    }, [getData]);

    return { detail, pendingApprovalId, isLoading, loadFailed, refetch: getData };
};

export default usePostpaidRuleEngine;
