import { useEffect, useState } from 'react';

import { useAppSelector } from '@src/hooks/store';
import { formatNumberWithLocalString } from '@utils/priceFormat';

import { getFareRuleV11API } from '../api';
import { FareInclusionItem, FareRuleV11Response, FareVariantDetails } from '../types/fareV11';
import { Flight } from '../types/Flight';

// Same "Category - detail" strings the pre-V11 search returned, so parse them the same way
const toInclusionItem = (inclusion: string): FareInclusionItem => {
    const [label, detail] = inclusion.split(' - ').map(part => part.trim());
    return { label, detail, isChargeable: !!detail?.toLowerCase().includes('chargeable') };
};

// FareUpsell returns a fare-family menu with new ResultIndexes, not one answer per fare - so inclusions come from FareRule
const getInclusions = (fareRule: FareRuleV11Response | false): FareInclusionItem[] => {
    if (!fareRule) return [];
    const unique = new Set(fareRule.fareRules.flatMap(r => r.FareInclusions || []).map(i => i.trim()));
    return Array.from(unique).filter(Boolean).map(toInclusionItem);
};

// Cheapest adult refund penalty before departure, from the onward journey's MiniFareRules.
// Zero fees are skipped: TBO sends 0 on fares whose fare rules say "Non Refundable", so 0 isn't proof of free cancellation.
const getCheapestCancellationFee = (fareRule: FareRuleV11Response | false): string | null => {
    const miniFareRules = fareRule ? fareRule.fareRules.find(r => r.MiniFareRules)?.MiniFareRules : null;
    const fees = (miniFareRules?.Rules || [])
        .filter(rule => rule.Type === 0 && !/no\s*show/i.test(rule.DepartureType || ''))
        .flatMap(rule => rule.PaxPenalties || [])
        .filter(penalty => penalty.PassengerType === 1 && typeof penalty.AirlineFee === 'number')
        .map(penalty => penalty.AirlineFee as number)
        .filter(fee => fee > 0);
    if (!fees.length) return null;
    return `${miniFareRules?.Currency || 'INR'} ${formatNumberWithLocalString(Math.min(...fees))}`;
};

export const useFareVariantDetails = (fareVariants: Flight[], enabled: boolean) => {
    const { role, id } = useAppSelector(state => state.reducer.auth);
    const { TraceId } = useAppSelector(state => state.reducer.airline);
    const [details, setDetails] = useState<Record<string, FareVariantDetails>>({});
    const [isLoading, setIsLoading] = useState(false);

    const resultIndexes = fareVariants.map(f => f.ResultIndex);
    const resultIndexKey = resultIndexes.join('|');

    useEffect(() => {
        if (!enabled || !TraceId || !resultIndexes.length) return undefined;
        let cancelled = false;

        const load = async () => {
            setIsLoading(true);
            const fareRules = await Promise.all(
                resultIndexes.map(ResultIndex =>
                    getFareRuleV11API({ userType: role, userId: id, TraceId, ResultIndex })
                )
            );
            if (cancelled) return;

            const next: Record<string, FareVariantDetails> = {};
            resultIndexes.forEach((resultIndex, i) => {
                next[resultIndex] = {
                    inclusions: getInclusions(fareRules[i]),
                    cancelFee: getCheapestCancellationFee(fareRules[i]),
                };
            });
            setDetails(next);
            setIsLoading(false);
        };

        load();
        return () => {
            cancelled = true;
        };
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [enabled, TraceId, resultIndexKey, role, id]);

    return { details, isLoading };
};
