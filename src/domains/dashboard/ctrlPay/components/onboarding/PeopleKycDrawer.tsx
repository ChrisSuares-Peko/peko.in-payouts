import { useState } from 'react';

import { DeleteOutlined, PlusOutlined } from '@ant-design/icons';
import { Alert, Button, Form, Typography } from 'antd';
import { FieldArray, Formik } from 'formik';

import DrawerModal from '@components/atomic/DrawerModal';
import TextInput from '@components/atomic/inputs/TextInput';

import KycFileField from './KycFileField';
import { PERSON_NAME_MAX_LENGTH } from '../../schema/inviteUserSchema';
import { PeopleKycValues, PersonKycValues, peopleKycSchema } from '../../schema/peopleKycSchema';
import { buildKycPacket, kycPacketErrorMessage } from '../../utils/kycPacket';
import { KYC_FILE_HINTS, MAX_KYC_PEOPLE, PeopleKycConfig } from '../../utils/peopleKyc';

const { Text } = Typography;

type SubmitStage = 'combining' | 'uploading';

const SUBMIT_LABELS: Record<SubmitStage, string> = {
    combining: 'Combining files',
    uploading: 'Uploading',
};

let personKeySeed = 0;

const newPerson = (): PersonKycValues => {
    personKeySeed += 1;
    return { key: `person-${personKeySeed}`, name: '', pan: null, idDocument: null };
};

interface PeopleKycDrawerProps {
    open: boolean;
    config: PeopleKycConfig;
    onClose: () => void;
    onUpload: (file: File) => Promise<boolean>;
}

const PeopleKycDrawer = ({ open, config, onClose, onUpload }: PeopleKycDrawerProps) => {
    const [initialValues] = useState<PeopleKycValues>(() => ({ people: [newPerson()] }));
    const [stage, setStage] = useState<SubmitStage | null>(null);
    const [packetError, setPacketError] = useState<string | null>(null);

    const close = () => {
        setPacketError(null);
        onClose();
    };

    const submit = async ({ people }: PeopleKycValues) => {
        setPacketError(null);
        setStage('combining');
        let packet: File;
        try {
            packet = await buildKycPacket(
                config,
                people.map(person => ({
                    name: person.name.trim(),
                    pan: person.pan as File,
                    idDocument: person.idDocument as File,
                }))
            );
        } catch (error) {
            setStage(null);
            setPacketError(kycPacketErrorMessage(error));
            return;
        }
        setStage('uploading');
        const uploaded = await onUpload(packet);
        setStage(null);
        if (uploaded) close();
    };

    return (
        <Formik<PeopleKycValues>
            initialValues={initialValues}
            validationSchema={peopleKycSchema}
            validateOnMount
            onSubmit={submit}
        >
            {({ values, isValid, isSubmitting, submitForm }) => {
                const handleClose = () => {
                    if (!isSubmitting) close();
                };
                const addLabel = `Add another ${config.personLabel.toLowerCase()}`;

                return (
                    <DrawerModal
                        open={open}
                        handleCancel={handleClose}
                        modalTitle={config.title}
                        closeIcon
                        footer={
                            <div className="grid grid-cols-2 gap-3 py-2">
                                <Button
                                    danger
                                    onClick={handleClose}
                                    disabled={isSubmitting}
                                    className="font-medium"
                                >
                                    Cancel
                                </Button>
                                <Button
                                    type="primary"
                                    onClick={submitForm}
                                    disabled={!isValid}
                                    loading={isSubmitting}
                                    className="font-medium"
                                >
                                    {stage ? SUBMIT_LABELS[stage] : 'Combine and upload'}
                                </Button>
                            </div>
                        }
                    >
                        <Form
                            layout="vertical"
                            onFinish={submitForm}
                            className="flex flex-col gap-4"
                        >
                            <div className="flex flex-col gap-2">
                                <Text className="text-sm text-textBody">{config.intro}</Text>
                                <Text className="text-sm text-textBody">{config.summary}</Text>
                            </div>
                            <FieldArray name="people">
                                {({ push, remove }) => (
                                    <>
                                        {values.people.map((person, index) => {
                                            const ownerLabel = `${config.personLabel} ${index + 1}`;
                                            return (
                                                <section
                                                    key={person.key}
                                                    aria-label={ownerLabel}
                                                    className="flex flex-col gap-3 rounded-xl border border-solid border-borderCard p-3"
                                                >
                                                    <div className="flex items-center justify-between gap-2">
                                                        <Text className="text-sm font-medium text-textHeadings">
                                                            {ownerLabel}
                                                        </Text>
                                                        {values.people.length > 1 && (
                                                            <Button
                                                                size="small"
                                                                type="text"
                                                                danger
                                                                icon={<DeleteOutlined />}
                                                                disabled={isSubmitting}
                                                                aria-label={`Remove ${ownerLabel}`}
                                                                onClick={() => remove(index)}
                                                            />
                                                        )}
                                                    </div>
                                                    <TextInput
                                                        name={`people.${index}.name`}
                                                        label="Full name"
                                                        isRequired
                                                        type="text"
                                                        placeholder="Name as on the PAN card"
                                                        allowAlphabetsAndSpecialCharacters={[
                                                            ' ',
                                                            '.',
                                                            "'",
                                                            '-',
                                                        ]}
                                                        maxLength={PERSON_NAME_MAX_LENGTH}
                                                        isDisabled={isSubmitting}
                                                        formItemClass="!mb-0"
                                                    />
                                                    <KycFileField
                                                        name={`people.${index}.pan`}
                                                        label="PAN card"
                                                        ownerLabel={ownerLabel}
                                                        hint={KYC_FILE_HINTS.pan}
                                                        disabled={isSubmitting}
                                                    />
                                                    <KycFileField
                                                        name={`people.${index}.idDocument`}
                                                        label="ID document"
                                                        ownerLabel={ownerLabel}
                                                        hint={KYC_FILE_HINTS.idDocument}
                                                        disabled={isSubmitting}
                                                    />
                                                </section>
                                            );
                                        })}
                                        <div className="flex flex-col gap-1">
                                            <Button
                                                type="dashed"
                                                icon={<PlusOutlined />}
                                                disabled={
                                                    isSubmitting ||
                                                    values.people.length >= MAX_KYC_PEOPLE
                                                }
                                                onClick={() => push(newPerson())}
                                                className="font-medium"
                                            >
                                                {addLabel}
                                            </Button>
                                            <Text className="text-xs text-textGreyLight">
                                                {values.people.length} of {MAX_KYC_PEOPLE} added
                                            </Text>
                                        </div>
                                    </>
                                )}
                            </FieldArray>
                            {packetError && <Alert type="error" showIcon message={packetError} />}
                        </Form>
                    </DrawerModal>
                );
            }}
        </Formik>
    );
};

export default PeopleKycDrawer;
