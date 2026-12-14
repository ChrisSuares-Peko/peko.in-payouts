import { DownloadOutlined } from '@ant-design/icons';
import { Button } from 'antd';
import { useNavigate } from 'react-router-dom';

import { PageHeader, StatusTag } from '@components/molecular/postpaidUi';

import { BillDetail } from '../../types';
import { billStatusMeta, periodLabel, statementPath } from '../../utils/billMeta';
import { monthLabel } from '../../utils/walletMeta';

const BillHeader = ({ bill }: { bill: BillDetail }) => {
    const navigate = useNavigate();
    const meta = billStatusMeta(bill);
    return (
        <PageHeader
            title={`${monthLabel(bill.billMonth)} bill`}
            tags={<StatusTag tone={meta.tone} label={meta.label} />}
            meta={`Billing period ${periodLabel(bill)}`}
            actions={
                bill.issued ? (
                    <Button
                        icon={<DownloadOutlined />}
                        onClick={() => navigate(statementPath(bill.billMonth))}
                    >
                        Download statement
                    </Button>
                ) : undefined
            }
        />
    );
};

export default BillHeader;
