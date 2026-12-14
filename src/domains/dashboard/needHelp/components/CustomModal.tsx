import React, { useCallback, useEffect, useRef, useState } from 'react';

import { Form } from 'antd';
import { FormikHelpers, FormikProps } from 'formik';

import FileUploadInput from '@components/atomic/inputs/FileUploadInput';
import InputTextArea from '@components/atomic/inputs/InputTextArea';
import SelectInput from '@components/atomic/inputs/SelectInput';
import CustomModalWithForm from '@components/molecular/modals/CustomModalWithForm';
import { useAppSelector } from '@src/hooks/store';

import useTicketCreate from '../hooks/useTicketCreate';
import { ticketSchema } from '../schema/index';

type Props = {
    open: boolean;
    closeModal: () => void;
    getTicketList: () => void;
    defaultModule?: string;
};

const CustomModal = ({ open, closeModal, getTicketList, defaultModule }: Props) => {
    const { handleTicketCreation, isLoading } = useTicketCreate();
    // eslint-disable-next-line @typescript-eslint/no-unused-vars
    const [file, setFile] = useState<any>('');
    const { moduleDetails, issueDetails } = useAppSelector(state => state.reducer.support);
    const formRef = useRef<FormikProps<any> | null>(null);
    const isModulePrefilled = useRef(false);

    useEffect(() => {
        const form = formRef.current;
        if (isModulePrefilled.current || !defaultModule || !form) return;
        if (!moduleDetails.some(option => option.value === defaultModule)) return;
        isModulePrefilled.current = true;
        if (!form.values.module) form.setFieldValue('module', defaultModule);
    }, [defaultModule, moduleDetails]);

    const handleFormSubmit = useCallback(
        async (values: any, { resetForm }: FormikHelpers<any>) => {
            try {
                const created = await handleTicketCreation(values);
                if (!created) {
                    return;
                }
                getTicketList();
                resetForm();
                closeModal();
            } catch (error) {
                // console.error('Error:', error);
            }
        },
        [closeModal, getTicketList, handleTicketCreation]
    );

    return (
        <CustomModalWithForm
            modalTitle="Raise a Ticket"
            isLoading={isLoading}
            open={open}
            handleCancel={closeModal}
            handleFormSubmit={handleFormSubmit}
            formRefName={formRef}
            initialValues={{
                issueType: '',
                module: '',
                description: '',
                screenshotImage: '',
            }}
            validationSchema={ticketSchema}
        >
            <Form layout="vertical">
                <SelectInput
                    name="issueType"
                    label="Issue Type"
                    options={issueDetails}
                    placeholder="Issue Type"
                    classes=" rounded-sm"
                    isRequired
                />
                <SelectInput
                    name="module"
                    label="Module"
                    options={moduleDetails}
                    placeholder="Module"
                    classes=" rounded-sm"
                    isRequired
                />
                <InputTextArea
                    name="description"
                    label="Description"
                    placeholder="Description"
                    size="large"
                    isRequired
                    maxLength={250}
                    showCount
                />
                <FileUploadInput
                    label="File Upload"
                    name="screenshot"
                    setFile={setFile}
                    subLabel="(Formats Supported: JPEG, JPG or PNG Max size: 500 KB)"
                    format="screenshotImageFormat"
                    // showNotification
                    allowFileDelete
                    showFileName
                    maxFileSize={500}
                />
            </Form>
        </CustomModalWithForm>
    );
};

export default CustomModal;
