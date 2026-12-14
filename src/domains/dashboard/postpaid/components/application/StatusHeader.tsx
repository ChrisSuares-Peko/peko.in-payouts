import { PageHeader, StatusTag } from '@components/molecular/postpaidUi';

import { PostpaidApplication } from '../../types';
import { APPLICATION_STATUS_META } from '../../utils/applicationMeta';

const StatusHeader = ({ application }: { application: PostpaidApplication }) => {
    const meta = APPLICATION_STATUS_META[application.status];
    return (
        <PageHeader
            title="Peko Postpaid application"
            tags={<StatusTag tone={meta.tone} label={meta.label} />}
            meta={`Application ID ${application.reference}`}
        />
    );
};

export default StatusHeader;
