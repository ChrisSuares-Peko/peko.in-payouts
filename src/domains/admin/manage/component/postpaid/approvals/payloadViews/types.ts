import { PostpaidApprovalRow } from '../../../../types/postpaid/approvals';
import { PostpaidSettings } from '../../../../types/postpaid/settings';

export type PayloadViewProps = {
    row: PostpaidApprovalRow;
    settings?: PostpaidSettings | null;
};
