import { ReactNode } from 'react';

import usePostpaidOverview, {
    PostpaidOverviewContext,
} from '../../../hooks/postpaid/usePostpaidOverview';

const PostpaidOverviewProvider = ({ children }: { children: ReactNode }) => {
    const state = usePostpaidOverview();
    return (
        <PostpaidOverviewContext.Provider value={state}>
            {children}
        </PostpaidOverviewContext.Provider>
    );
};

export default PostpaidOverviewProvider;
