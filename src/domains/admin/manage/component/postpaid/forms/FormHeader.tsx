import {
    AppstoreOutlined,
    DiffOutlined,
    FileProtectOutlined,
    FormOutlined,
    UnorderedListOutlined,
} from '@ant-design/icons';
import { Alert, Button } from 'antd';
import { useNavigate } from 'react-router-dom';

import { FormDefinition } from '@components/molecular/postpaidForm/types';
import { StatusTag } from '@components/molecular/statusTag';

import { FORM_STATUS_META, formsListPath } from './statusMeta';
import { OnboardingFormDetail } from '../../../types/postpaid/forms';
import { ChangeList } from '../../../utils/postpaid/approvalDiff';
import DetailHeader from '../common/DetailHeader';
import PendingChangeBanner from '../common/PendingChangeBanner';

type FormHeaderProps = {
    detail: OnboardingFormDetail;
    values: FormDefinition;
    pendingApprovalId: string | null;
    changes: ChangeList | null;
    dirty: boolean;
    isSaving: boolean;
    onPreview: () => void;
    onSave: () => void;
    onPublish: () => void;
};

export const formLine = (detail: OnboardingFormDetail) => {
    if (detail.status !== 'draft') {
        return `This version is ${FORM_STATUS_META[detail.status].label.toLowerCase()} and read-only.`;
    }
    return detail.version > 1
        ? `Based on v${detail.version - 1}, which corporates see today. They get this version once it’s approved.`
        : 'The first version. Corporates get it once it’s approved.';
};

const FormHeader = ({
    detail,
    values,
    pendingApprovalId,
    changes,
    dirty,
    isSaving,
    onPreview,
    onSave,
    onPublish,
}: FormHeaderProps) => {
    const navigate = useNavigate();
    const meta = FORM_STATUS_META[detail.status];
    const isDraft = detail.status === 'draft';
    const isLocked = pendingApprovalId !== null || !isDraft;

    return (
        <DetailHeader
            icon={<FormOutlined />}
            title={detail.name}
            backLabel="Back to forms"
            onBack={() => navigate(formsListPath())}
            tags={
                <>
                    <StatusTag tone={meta.tone} label={meta.label} />
                    <StatusTag tone="muted" dot={false} label={`v${detail.version}`} />
                </>
            }
            meta={formLine(detail)}
            actions={
                <>
                    <Button onClick={onPreview}>Preview full form</Button>
                    <Button disabled={isLocked || !dirty} loading={isSaving} onClick={onSave}>
                        Save draft
                    </Button>
                    <Button type="primary" disabled={isLocked} onClick={onPublish}>
                        Send for approval
                    </Button>
                </>
            }
            chips={[
                {
                    key: 'sections',
                    icon: <AppstoreOutlined />,
                    value: values.layout.sections.length,
                    label: 'sections',
                },
                {
                    key: 'questions',
                    icon: <UnorderedListOutlined />,
                    value: values.fields.length,
                    label: 'questions',
                },
                {
                    key: 'documents',
                    icon: <FileProtectOutlined />,
                    value: values.requiredDocuments.length,
                    label: 'documents',
                },
                ...(changes && detail.version > 1
                    ? [
                          {
                              key: 'changes',
                              icon: <DiffOutlined />,
                              value: changes.count,
                              label: `changes from v${detail.version - 1}`,
                          },
                      ]
                    : []),
            ]}
            below={
                <>
                    {pendingApprovalId !== null && (
                        <PendingChangeBanner kind="form" approvalId={pendingApprovalId} />
                    )}
                    {!isDraft && (
                        <Alert
                            type="info"
                            showIcon
                            className="rounded-xl"
                            message={`This version is ${meta.label.toLowerCase()} and read-only`}
                            description="Create a new draft with the same name to change the form corporates see."
                        />
                    )}
                </>
            }
        />
    );
};

export default FormHeader;
