import { useMemo } from 'react';

import { useAppSelector } from '@src/hooks/store';

import { POSTPAID_PAGES, PostpaidPage } from '../../component/postpaid/common/postpaidPages';
import { POSTPAID_SERVICE_CATEGORY } from '../../component/postpaid/common/postpaidPaths';

export type PostpaidNavData = {
    hasAccess: boolean;
    pages: PostpaidPage[];
};

const usePostpaidNavData = (): PostpaidNavData => {
    const services = useAppSelector(state => state.reducer.services.services?.data);

    return useMemo(() => {
        const postpaid = services?.find(
            item =>
                item.serviceCategory?.toLowerCase() === POSTPAID_SERVICE_CATEGORY.toLowerCase() &&
                item.hasAccess
        );
        if (!postpaid) return { hasAccess: false, pages: [] };

        const granted = new Set(
            (postpaid.services ?? []).flatMap(group =>
                (group.services ?? []).filter(sub => sub.hasAccess).map(sub => sub.service)
            )
        );
        return {
            hasAccess: true,
            pages: POSTPAID_PAGES.filter(page => !page.subService || granted.has(page.subService)),
        };
    }, [services]);
};

export default usePostpaidNavData;
