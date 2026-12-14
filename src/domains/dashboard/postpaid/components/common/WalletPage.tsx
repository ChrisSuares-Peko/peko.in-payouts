import { ReactNode } from 'react';

import { Button, Result, Skeleton } from 'antd';
import { Navigate } from 'react-router-dom';

import { paths } from '@src/routes/paths';

import PostpaidPage, { PageWidth } from './PostpaidPage';
import usePostpaidWallet from '../../hooks/usePostpaidWallet';
import { PostpaidWallet } from '../../types';

type WalletPageProps = {
    width?: PageWidth;
    children: (wallet: PostpaidWallet) => ReactNode;
};

const WalletPage = ({ width = 'wide', children }: WalletPageProps) => {
    const { wallet, isLoading, loadFailed, refetch } = usePostpaidWallet();

    if (isLoading) return <Skeleton active paragraph={{ rows: 10 }} />;
    if (loadFailed) {
        return (
            <Result
                status="warning"
                title="We couldn’t load your Postpaid account"
                extra={
                    <Button type="primary" onClick={refetch}>
                        Try again
                    </Button>
                }
            />
        );
    }
    if (!wallet) return <Navigate to={paths.dashboard.postpaid} replace />;

    return <PostpaidPage width={width}>{children(wallet)}</PostpaidPage>;
};

export default WalletPage;
