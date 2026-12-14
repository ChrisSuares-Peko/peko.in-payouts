import { useCallback, useEffect, useRef, useState } from 'react';

import { useAppSelector } from '@src/hooks/store';

import { getAccountingGoLiveDate } from '../api/accountingPeriod';
import {
    getManualSubscriptionPackages,
    getManualSubscriptionQuote,
    recordManualSubscription,
} from '../api/manualSubscription';
import { getSubscriberLedgerList } from '../api/subscriberLedger';
import {
    ManualSubscriptionCatalogue,
    ManualSubscriptionQuote,
    ManualSubscriptionQuoteParams,
    ManualSubscriptionRecordPayload,
} from '../types/manualSubscription';
import { SubscriberLedgerRow } from '../types/subscriberLedger';

const useManualSubscription = () => {
    const { role, id } = useAppSelector(state => state.reducer.auth);
    const [customers, setCustomers] = useState<SubscriberLedgerRow[]>([]);
    const [isSearching, setIsSearching] = useState(false);
    const [catalogue, setCatalogue] = useState<ManualSubscriptionCatalogue | null>(null);
    const [isLoadingCatalogue, setIsLoadingCatalogue] = useState(false);
    const [quote, setQuote] = useState<ManualSubscriptionQuote | null>(null);
    const [quoteReason, setQuoteReason] = useState<string | null>(null);
    const [quoteRefused, setQuoteRefused] = useState(false);
    const [isQuoting, setIsQuoting] = useState(false);
    const [goLiveDate, setGoLiveDate] = useState<string | null>(null);
    const quoteRequest = useRef(0);

    useEffect(() => {
        let active = true;
        getAccountingGoLiveDate({ userId: id, userType: role }).then(result => {
            if (active && result) setGoLiveDate(result.date);
        });
        return () => {
            active = false;
        };
    }, [id, role]);

    const searchCustomers = useCallback(
        async (searchText: string) => {
            setIsSearching(true);
            const result = await getSubscriberLedgerList({
                userId: id,
                userType: role,
                page: 1,
                itemsPerPage: 10,
                searchText,
            });
            setIsSearching(false);
            setCustomers(result ? result.subscribers : []);
        },
        [id, role]
    );

    const loadCatalogue = useCallback(
        async (credentialId: string) => {
            setIsLoadingCatalogue(true);
            setCatalogue(null);
            const result = await getManualSubscriptionPackages({
                userId: id,
                userType: role,
                credentialId,
            });
            setIsLoadingCatalogue(false);
            setCatalogue(result || null);
        },
        [id, role]
    );

    const clearQuote = useCallback(() => {
        quoteRequest.current += 1;
        setQuote(null);
        setQuoteReason(null);
        setQuoteRefused(false);
        setIsQuoting(false);
    }, []);

    const requestQuote = useCallback(
        async (params: ManualSubscriptionQuoteParams) => {
            quoteRequest.current += 1;
            const request = quoteRequest.current;
            setIsQuoting(true);
            const result = await getManualSubscriptionQuote({
                userId: id,
                userType: role,
                ...params,
            });
            if (request !== quoteRequest.current) return;
            setIsQuoting(false);
            if (result.ok) {
                setQuote(result.quote);
                setQuoteReason(null);
                setQuoteRefused(false);
                return;
            }
            setQuote(null);
            setQuoteReason(result.reason);
            setQuoteRefused(result.refused);
        },
        [id, role]
    );

    const record = useCallback(
        (body: ManualSubscriptionRecordPayload) =>
            recordManualSubscription({ userId: id, userType: role, ...body }),
        [id, role]
    );

    return {
        customers,
        isSearching,
        searchCustomers,
        catalogue,
        isLoadingCatalogue,
        loadCatalogue,
        quote,
        quoteReason,
        quoteRefused,
        isQuoting,
        requestQuote,
        clearQuote,
        goLiveDate,
        record,
    };
};

export default useManualSubscription;
