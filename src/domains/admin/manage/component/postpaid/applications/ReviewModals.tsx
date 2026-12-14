import RemarksModal from './RemarksModal';
import RequestInfoModal from './RequestInfoModal';
import useApplicationReview from '../../../hooks/postpaid/useApplicationReview';
import {
    AdminApplicationDocument,
    PostpaidApplicationDetail,
} from '../../../types/postpaid/applications';

export type ReviewModal =
    | { kind: 'none' }
    | { kind: 'reject' }
    | { kind: 'request' }
    | { kind: 'rejectDocument'; document: AdminApplicationDocument };

type ReviewModalsProps = {
    detail: PostpaidApplicationDetail;
    modal: ReviewModal;
    canReview: boolean;
    review: ReturnType<typeof useApplicationReview>;
    onClose: () => void;
};

const ReviewModals = ({ detail, modal, canReview, review, onClose }: ReviewModalsProps) => {
    const document = modal.kind === 'rejectDocument' ? modal.document : null;
    return (
        <>
            <RemarksModal
                open={modal.kind === 'reject'}
                title={`Reject ${detail.reference}`}
                description="The corporate sees this reason on their status page and can apply again after 90 days."
                label="Reason"
                placeholder="Why this application is not approved"
                confirmLabel="Reject application"
                isBusy={review.isBusy}
                onCancel={onClose}
                onConfirm={async remarks => {
                    if (await review.reject(detail.id, remarks)) onClose();
                }}
            />
            <RemarksModal
                open={document !== null}
                title={`Reject ${document?.originalName ?? 'document'}`}
                description="The reason is shown to the corporate next to the file."
                label="Reason"
                placeholder="What is wrong with this file"
                confirmLabel="Reject document"
                isBusy={review.isBusy}
                onCancel={onClose}
                onConfirm={async remarks => {
                    if (!document) return;
                    if (await review.reviewDocument(detail.id, document.id, 'rejected', remarks)) {
                        onClose();
                    }
                }}
            />
            {canReview && (
                <RequestInfoModal
                    open={modal.kind === 'request'}
                    detail={detail}
                    isBusy={review.isBusy}
                    onCancel={onClose}
                    onSubmit={values => review.requestInfo(detail.id, values)}
                />
            )}
        </>
    );
};

export default ReviewModals;
