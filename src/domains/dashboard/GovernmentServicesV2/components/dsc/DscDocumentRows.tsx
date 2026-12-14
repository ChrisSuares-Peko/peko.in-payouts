import { Flex, Skeleton, Typography } from 'antd';

import ObjectionDocumentUploadField from '../objection/ObjectionDocumentUploadField';

const { Text } = Typography;

export interface DscDocumentRow {
    key: string;
    label: string;
    isRequired: boolean;
    fileName?: string;
    isUploading?: boolean;
    error?: string;
    onFileSelect: (file: File) => void;
}

interface DscDocumentRowsProps {
    title: string;
    rows: DscDocumentRow[];
    isLoading: boolean;
    // Required papers IndiaFilings' list doesn't offer, so they can't be uploaded from here.
    unavailable: string[];
}

const DscDocumentRows = ({ title, rows, isLoading, unavailable }: DscDocumentRowsProps) => {
    if (isLoading) return <Skeleton active paragraph={{ rows: 3 }} />;
    if (rows.length === 0 && unavailable.length === 0) return null;

    return (
        <Flex vertical gap={16}>
            <Text strong className="!text-[16px]">
                {title}
            </Text>
            {rows.map((row) => (
                <ObjectionDocumentUploadField
                    key={row.key}
                    label={row.label}
                    required={row.isRequired}
                    fileName={row.fileName}
                    isUploading={row.isUploading}
                    error={row.error}
                    onFileSelect={row.onFileSelect}
                    onRemove={() => {}}
                />
            ))}
            {unavailable.map((label) => (
                <Text key={label} type="danger" className="!text-[13px]">
                    {label} is required but isn&apos;t available to upload yet. Please contact your relationship manager.
                </Text>
            ))}
        </Flex>
    );
};

export default DscDocumentRows;
