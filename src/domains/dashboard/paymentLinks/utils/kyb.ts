import dayjs from 'dayjs';
import customParseFormat from 'dayjs/plugin/customParseFormat';

import formatBytes from '@domains/dashboard/globalBusinessSetup/utils/formatFileSize';

import { KYB_DATE_FORMAT, kybFieldsSchema } from '../schema/kybSchema';
import type {
    KybApplicationDetails,
    KybChecklistDocument,
    KybFieldValues,
    KybFormField,
    KybFormStep,
    KybUploadedDocument,
} from '../types/kybTypes';

dayjs.extend(customParseFormat);

const ISO_DATE_FORMAT = 'YYYY-MM-DD';

const convertDate = (value: string, from: string, to: string) => {
    const date = dayjs(value, from, true);
    return date.isValid() ? date.format(to) : value;
};

export const stepFields = (step: KybFormStep) => step.groups.flatMap(group => group.fields);

export const toFormValues = (
    fields: KybFormField[],
    saved: KybFieldValues | null | undefined
): KybFieldValues =>
    Object.fromEntries(
        fields.map(field => {
            const value = saved?.[field.name] ?? '';
            return [
                field.name,
                field.type === 'date' && value
                    ? convertDate(value, ISO_DATE_FORMAT, KYB_DATE_FORMAT)
                    : value,
            ];
        })
    );

export const toPayload = (fields: KybFormField[], values: KybFieldValues): KybFieldValues =>
    Object.fromEntries(
        fields
            .filter(field => (values[field.name] ?? '') !== '')
            .map(field => [
                field.name,
                field.type === 'date'
                    ? convertDate(values[field.name], KYB_DATE_FORMAT, ISO_DATE_FORMAT)
                    : values[field.name],
            ])
    );

export const isStepComplete = (step: KybFormStep, details: KybApplicationDetails) => {
    const saved = details[step.key];
    if (!saved) return false;
    const fields = stepFields(step);
    return kybFieldsSchema(fields).isValidSync(toFormValues(fields, saved));
};

export const firstIncompleteStepIndex = (steps: KybFormStep[], details: KybApplicationDetails) => {
    const index = steps.findIndex(step => !isStepComplete(step, details));
    return index === -1 ? steps.length : index;
};

const extensionOf = (fileName: string) => {
    const dot = fileName.lastIndexOf('.');
    return dot >= 0 ? fileName.slice(dot + 1).toLowerCase() : '';
};

export const uploadedBytes = (
    documents: KybChecklistDocument[],
    uploaded: Record<string, KybUploadedDocument>,
    exceptDocumentName?: string
) =>
    documents.reduce(
        (total, document) =>
            document.documentName === exceptDocumentName
                ? total
                : total + (uploaded[document.documentName]?.sizeBytes ?? 0),
        0
    );

export const kybFileError = ({
    file,
    document,
    documents,
    uploaded,
    acceptedFormats,
    maxTotalBytes,
}: {
    file: File;
    document: KybChecklistDocument;
    documents: KybChecklistDocument[];
    uploaded: Record<string, KybUploadedDocument>;
    acceptedFormats: string[];
    maxTotalBytes: number;
}): string | null => {
    if (!acceptedFormats.includes(extensionOf(file.name))) {
        return 'Please upload the document as a PDF, JPG or PNG file.';
    }
    if (file.size > document.maxBytes) {
        return `${document.label} must be ${formatBytes(document.maxBytes)} or smaller. Please upload a smaller file.`;
    }
    const total = uploadedBytes(documents, uploaded, document.documentName) + file.size;
    if (total > maxTotalBytes) {
        return `Your documents would come to ${formatBytes(total)}, over the ${formatBytes(maxTotalBytes)} total limit. Please remove some or use smaller files.`;
    }
    return null;
};

export const missingRequiredDocuments = (
    documents: KybChecklistDocument[],
    uploaded: Record<string, KybUploadedDocument>
) => documents.filter(document => document.required && !uploaded[document.documentName]);

export const acceptAttribute = (acceptedFormats: string[]) =>
    acceptedFormats.map(format => `.${format}`).join(',');

export const scrollToFirstError = () =>
    window.setTimeout(() => {
        document
            .querySelector('.ant-form-item-has-error, [data-form-error="true"]')
            ?.scrollIntoView?.({ behavior: 'smooth', block: 'center' });
    }, 0);
