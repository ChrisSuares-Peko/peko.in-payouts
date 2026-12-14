import { Flex, Typography } from 'antd';
import { FormikProps } from 'formik';

import TextAreaInput from '@components/atomic/inputs/TextAreaInput';
import CustomModalWithForm from '@components/molecular/modals/CustomModalWithForm';

import RequestInfoRows from './RequestInfoRows';
import { REMARKS_MAX } from './statusMeta';
import postpaidRequestInfoSchema from '../../../schema/postpaid/postpaidRequestInfoSchema';
import { PostpaidApplicationDetail, RequestInfoValues } from '../../../types/postpaid/applications';

type RequestInfoModalProps = {
    open: boolean;
    detail: PostpaidApplicationDetail;
    isBusy: boolean;
    onCancel: () => void;
    onSubmit: (values: RequestInfoValues) => Promise<boolean>;
};

const RequestInfoModal = ({ open, detail, isBusy, onCancel, onSubmit }: RequestInfoModalProps) => {
    const slotOptions = detail.form.requiredDocuments.map(document => ({
        value: document.documentType,
        label: document.label,
    }));
    const initialValues: RequestInfoValues = {
        remarks: '',
        requests: [{ documentType: slotOptions[0]?.value ?? '', title: '', description: '' }],
    };

    return (
        <CustomModalWithForm
            open={open}
            modalTitle={`Request information · ${detail.reference}`}
            initialValues={initialValues}
            validationSchema={postpaidRequestInfoSchema}
            reinitialise
            width={720}
            isLoading={isBusy}
            firstBtnTxt="Send request"
            handleCancel={onCancel}
            handleFormSubmit={async (values: RequestInfoValues) => {
                const sent = await onSubmit({
                    remarks: values.remarks.trim(),
                    requests: values.requests.map(request => ({
                        documentType: request.documentType,
                        title: request.title.trim(),
                        description: request.description.trim(),
                    })),
                });
                if (sent) onCancel();
            }}
        >
            {({ values }: FormikProps<RequestInfoValues>) => (
                <Flex vertical gap={12}>
                    <Typography.Text className="text-sm text-textBody">
                        The corporate sees the note and one upload slot per request. Uploads reopen
                        for them until they send the documents back.
                    </Typography.Text>
                    <TextAreaInput
                        name="remarks"
                        label="Note to the corporate (optional)"
                        placeholder="Why these documents are needed"
                        maxLength={REMARKS_MAX}
                    />
                    <RequestInfoRows rows={values.requests} slotOptions={slotOptions} />
                </Flex>
            )}
        </CustomModalWithForm>
    );
};

export default RequestInfoModal;
