import { KeyValueTable, SectionCard } from '@components/molecular/postpaidUi';

import { PostpaidApplication } from '../../types';
import { formatDateTime, summaryOf } from '../../utils/applicationMeta';

const ApplicationSummary = ({ application }: { application: PostpaidApplication }) => {
    const summary = summaryOf(application);
    return (
        <SectionCard title="Application summary">
            <KeyValueTable
                rows={[
                    { key: 'id', label: 'Application ID', value: application.reference },
                    { key: 'company', label: 'Company', value: summary.company || '-' },
                    {
                        key: 'submitted',
                        label: 'Submitted',
                        value: formatDateTime(application.submittedAt),
                    },
                    {
                        key: 'documents',
                        label: 'Documents',
                        value: `${summary.documents} ${summary.documents === 1 ? 'file' : 'files'}`,
                    },
                    {
                        key: 'signatory',
                        label: 'Authorised signatory',
                        value: summary.signatory || '-',
                    },
                ]}
            />
        </SectionCard>
    );
};

export default ApplicationSummary;
