import { DownloadOutlined } from '@ant-design/icons';
import { Button, Flex, Result, Skeleton } from 'antd';
import { useNavigate, useParams } from 'react-router-dom';

import PostpaidPage from '../components/common/PostpaidPage';
import StatementDocument from '../components/statement/StatementDocument';
import useBilledTo from '../hooks/useBilledTo';
import usePostpaidStatement from '../hooks/usePostpaidStatement';
import useStatementPdf from '../hooks/useStatementPdf';
import { dashboardPath } from '../utils/walletMeta';

const StatementPage = () => {
    const { billMonth = '' } = useParams<{ billMonth: string }>();
    const navigate = useNavigate();
    const { statement, isLoading, loadFailed, refetch } = usePostpaidStatement(billMonth);
    const { billedTo } = useBilledTo(statement?.billedTo.name);
    const { download, isDownloading } = useStatementPdf(billMonth);

    if (isLoading) return <Skeleton active paragraph={{ rows: 10 }} />;
    if (loadFailed || !statement) {
        return (
            <Result
                status="warning"
                title="We couldn’t load this statement"
                extra={
                    <Flex gap={8} justify="center">
                        <Button onClick={() => navigate(dashboardPath())}>
                            Back to Peko Postpaid
                        </Button>
                        <Button type="primary" onClick={refetch}>
                            Try again
                        </Button>
                    </Flex>
                }
            />
        );
    }

    return (
        <PostpaidPage>
            <StatementDocument statement={statement} billedTo={billedTo} />
            <Flex justify="center" gap={8} className="print:hidden">
                <Button
                    type="primary"
                    size="large"
                    icon={<DownloadOutlined />}
                    loading={isDownloading}
                    onClick={download}
                >
                    Download PDF
                </Button>
            </Flex>
        </PostpaidPage>
    );
};

export default StatementPage;
