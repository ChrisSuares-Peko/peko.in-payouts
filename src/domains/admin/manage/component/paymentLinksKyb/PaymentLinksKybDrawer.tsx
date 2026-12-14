import { Alert, Button, Col, Flex, Result, Row, Skeleton, Typography } from 'antd';

import DrawerModal from '@components/atomic/DrawerModal';
import FieldLabelValue from '@components/molecular/Text/FieldLabelValue';
import { formatCompleteDate } from '@utils/dateFormat';

import KybCredentialsForm from './KybCredentialsForm';
import KybDecisionForm from './KybDecisionForm';
import KybDetailsSection from './KybDetailsSection';
import KybDocumentsSection from './KybDocumentsSection';
import KybSection from './KybSection';
import KybStatusTag from './KybStatusTag';
import KybVendorEmailSection from './KybVendorEmailSection';
import usePaymentLinksKybApplication from '../../hooks/paymentLinksKyb/usePaymentLinksKybApplication';
import { PaymentLinksKybDetail } from '../../types/paymentLinksKyb';

interface PaymentLinksKybDrawerProps {
    credentialId: number | null;
    open: boolean;
    canUpdate: boolean;
    onClose: () => void;
    onChanged: () => void;
}

const dateOrEmpty = (value: string | null) => (value ? formatCompleteDate(value) : null);

const ApplicationDetails = ({ application }: { application: PaymentLinksKybDetail }) => (
    <KybSection title="Application">
        <Row gutter={[16, 4]}>
            <Col xs={24} sm={12}>
                <FieldLabelValue label="Contact person" value={application.contactPersonName} />
            </Col>
            <Col xs={24} sm={12}>
                <FieldLabelValue label="Account number" value={application.accountNumber} />
            </Col>
            <Col xs={24} sm={12}>
                <FieldLabelValue label="Email" value={application.email} />
            </Col>
            <Col xs={24} sm={12}>
                <FieldLabelValue label="Mobile number" value={application.mobileNo} />
            </Col>
            <Col xs={24} sm={12}>
                <FieldLabelValue label="Entity type" value={application.businessTypeLabel} />
            </Col>
            <Col xs={24} sm={12}>
                <FieldLabelValue label="KYB reference" value={application.kybReference} />
            </Col>
            <Col xs={24} sm={12}>
                <FieldLabelValue label="Submitted" value={dateOrEmpty(application.submittedAt)} />
            </Col>
            <Col xs={24} sm={12}>
                <FieldLabelValue
                    label="Last reviewed"
                    value={dateOrEmpty(application.reviewedAt)}
                />
            </Col>
        </Row>
        {application.status === 'REJECTED' && application.rejectionReason && (
            <Alert
                type="error"
                showIcon
                message="Rejection reason"
                description={application.rejectionReason}
            />
        )}
    </KybSection>
);

const PaymentLinksKybDrawer = ({
    credentialId,
    open,
    canUpdate,
    onClose,
    onChanged,
}: PaymentLinksKybDrawerProps) => {
    const {
        application,
        isLoading,
        loadFailed,
        busyKey,
        reload,
        decide,
        saveCredentials,
        retryVendorEmail,
        openDocument,
    } = usePaymentLinksKybApplication({ credentialId, open, onChanged });
    const busy = busyKey !== null;

    const renderBody = () => {
        if (isLoading && !application) {
            return <Skeleton active paragraph={{ rows: 12 }} />;
        }
        if (!application) {
            return loadFailed ? (
                <Result
                    status="warning"
                    title="We could not load this application"
                    subTitle="Please try again in a moment."
                    extra={<Button onClick={reload}>Try Again</Button>}
                />
            ) : null;
        }
        return (
            <Flex vertical gap={16}>
                <Flex justify="space-between" align="start" gap={12}>
                    <Typography.Title level={5} className="!mb-0">
                        {application.companyName || 'Unnamed corporate'}
                    </Typography.Title>
                    <KybStatusTag status={application.status} />
                </Flex>
                <ApplicationDetails application={application} />
                <KybDetailsSection sections={application.details} />
                <KybDocumentsSection
                    documents={application.documents}
                    busyKey={busyKey}
                    onOpen={openDocument}
                />
                {application.status === 'UNDER_REVIEW' && (
                    <KybVendorEmailSection
                        vendorEmail={application.vendorEmail}
                        canSend={canUpdate}
                        sending={busyKey === 'vendorEmail'}
                        disabled={busy}
                        onSend={retryVendorEmail}
                    />
                )}
                <KybCredentialsForm
                    credentials={application.credentials}
                    canUpdate={canUpdate}
                    editable={application.canEditCredentials}
                    saving={busyKey === 'credentials'}
                    disabled={busy}
                    onSave={saveCredentials}
                />
                {canUpdate && (
                    <KybDecisionForm
                        application={application}
                        saving={busyKey === 'decision'}
                        disabled={busy}
                        onDecide={decide}
                    />
                )}
            </Flex>
        );
    };

    return (
        <DrawerModal
            open={open}
            handleCancel={onClose}
            modalTitle="Business verification"
            closeIcon
            width={560}
        >
            {renderBody()}
        </DrawerModal>
    );
};

export default PaymentLinksKybDrawer;
