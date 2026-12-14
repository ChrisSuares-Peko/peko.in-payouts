import { ReactElement, useEffect, useRef, useState } from 'react';

import { DeleteOutlined, FileTextOutlined, UploadOutlined } from '@ant-design/icons';
import { Button, Form, Typography, Upload } from 'antd';
import { useField } from 'formik';

import formatBytes from '@domains/dashboard/globalBusinessSetup/utils/formatFileSize';

import { kycFileProblem } from '../../utils/kycPacket';
import { ACCEPTED_DOCUMENT_EXTENSIONS } from '../../utils/onboarding';

const { Text } = Typography;

interface KycFileFieldProps {
    name: string;
    label: string;
    ownerLabel: string;
    hint?: string;
    disabled?: boolean;
}

const KycFileField = ({ name, label, ownerLabel, hint, disabled = false }: KycFileFieldProps) => {
    const [field, meta, helpers] = useField<File | null>(name);
    const [checking, setChecking] = useState(false);
    const [rejection, setRejection] = useState<string | null>(null);
    const latestPick = useRef(0);
    const latestHelpers = useRef(helpers);
    latestHelpers.current = helpers;
    const file = field.value;
    const error = rejection ?? (meta.touched && meta.error ? meta.error : undefined);
    const locked = disabled || checking;

    useEffect(
        () => () => {
            latestPick.current += 1;
        },
        []
    );

    const pick = async (picked: File) => {
        latestPick.current += 1;
        const pickId = latestPick.current;
        setRejection(null);
        setChecking(true);
        const problem = await kycFileProblem(picked);
        if (pickId !== latestPick.current) return;
        setChecking(false);
        await latestHelpers.current.setValue(problem ? null : picked);
        latestHelpers.current.setTouched(true);
        if (problem) setRejection(problem);
    };

    const clear = async () => {
        latestPick.current += 1;
        setRejection(null);
        await latestHelpers.current.setValue(null);
        latestHelpers.current.setTouched(true);
    };

    const picker = (button: ReactElement) => (
        <Upload
            accept={ACCEPTED_DOCUMENT_EXTENSIONS}
            showUploadList={false}
            disabled={locked}
            beforeUpload={picked => {
                pick(picked);
                return false;
            }}
        >
            {button}
        </Upload>
    );

    return (
        <Form.Item
            label={label}
            required
            colon={false}
            validateStatus={error ? 'error' : ''}
            help={error}
            extra={hint && <Text className="text-xs text-textGreyLight">{hint}</Text>}
            className="!mb-0"
        >
            {file ? (
                <div className="flex items-center gap-2 rounded-lg border border-solid border-borderCard px-3 py-2">
                    <FileTextOutlined className="shrink-0 text-textBody" />
                    <div className="flex min-w-0 flex-1 flex-col">
                        <Text
                            className="truncate text-xs font-medium text-textHeadings"
                            title={file.name}
                        >
                            {file.name}
                        </Text>
                        <Text className="text-[11px] text-textGreyLight">
                            {formatBytes(file.size)}
                        </Text>
                    </div>
                    {picker(
                        <Button
                            size="small"
                            loading={checking}
                            disabled={locked}
                            aria-label={`Replace ${label} of ${ownerLabel}`}
                            className="font-medium"
                        >
                            Replace
                        </Button>
                    )}
                    <Button
                        size="small"
                        danger
                        icon={<DeleteOutlined />}
                        disabled={locked}
                        aria-label={`Remove ${label} of ${ownerLabel}`}
                        onClick={clear}
                    />
                </div>
            ) : (
                picker(
                    <Button
                        icon={<UploadOutlined />}
                        loading={checking}
                        disabled={locked}
                        aria-label={`Attach ${label} of ${ownerLabel}`}
                        className="font-medium"
                    >
                        {checking ? 'Checking file' : 'Attach'}
                    </Button>
                )
            )}
        </Form.Item>
    );
};

export default KycFileField;
