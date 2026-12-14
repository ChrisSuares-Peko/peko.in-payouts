import { useCallback } from 'react';

import { useAppSelector } from '@src/hooks/store';

import { POSTPAID_STATEMENT_CONVENTION } from './postpaidColumns';
import { downloadPostpaidStatement, getPostpaidStatement } from '../../../api/subscriberPostpaid';
import { manualJournalPath } from '../../../config/manualOperations';
import LedgerStatementPanel, {
    LedgerStatementFilters,
    StatementFormat,
} from '../LedgerStatementPanel';

const ORDER_LINE_TYPES = ['Purchase', 'Refund'];

export const postpaidPostingLink = (row: { type: string; reference: string | null }) =>
    ORDER_LINE_TYPES.includes(row.type) && row.reference ? manualJournalPath(row.reference) : null;

type PostpaidStatementPanelProps = {
    credentialId: string;
    subscriberName: string;
    range: { from: string; to: string };
};

const PostpaidStatementPanel = ({
    credentialId,
    subscriberName,
    range,
}: PostpaidStatementPanelProps) => {
    const { role, id } = useAppSelector(state => state.reducer.auth);

    const load = useCallback(
        (filters: LedgerStatementFilters) =>
            getPostpaidStatement({ userId: id, userType: role, credentialId, ...filters }),
        [id, role, credentialId]
    );

    const download = useCallback(
        (format: StatementFormat, filters: LedgerStatementFilters) =>
            downloadPostpaidStatement({
                userId: id,
                userType: role,
                credentialId,
                format,
                ...filters,
            }),
        [id, role, credentialId]
    );

    return (
        <LedgerStatementPanel
            description={`Every movement on ${subscriberName}'s Postpaid account in the range, one line each: purchases on Postpaid credit and their refunds, payments received and reversed, and late fees and waivers. Posted says whether each line reached the books; a payment reaches them against the ledger account set in Postpaid Settings, and late fees are not booked yet.`}
            partyName={`${subscriberName} Postpaid`}
            range={range}
            convention={POSTPAID_STATEMENT_CONVENTION}
            filterable
            load={load}
            download={download}
            postingLink={postpaidPostingLink}
        />
    );
};

export default PostpaidStatementPanel;
