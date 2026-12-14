import type {
    KybApplicationStatus,
    KybFieldValues,
    KybStatus,
    KybUploadedDocument,
} from '../types/kybTypes';

const APPLICATION_STATUSES: KybApplicationStatus[] = [
    'PENDING',
    'SUBMITTED',
    'UNDER_REVIEW',
    'VERIFIED',
    'REJECTED',
];

const isRecord = (value: unknown): value is Record<string, unknown> =>
    typeof value === 'object' && value !== null && !Array.isArray(value);

const isApplicationStatus = (value: unknown): value is KybApplicationStatus =>
    APPLICATION_STATUSES.some(status => status === value);

const textOrNull = (value: unknown) => (typeof value === 'string' ? value : null);

const byteCount = (value: unknown) =>
    typeof value === 'number' && Number.isFinite(value) && value >= 0 ? value : 0;

const savedValuesOf = (value: unknown): KybFieldValues | null =>
    isRecord(value)
        ? Object.fromEntries(
              Object.entries(value).filter(
                  (entry): entry is [string, string] => typeof entry[1] === 'string'
              )
          )
        : null;

const uploadedDocumentOf = (document: Record<string, unknown>): KybUploadedDocument => ({
    fileName: textOrNull(document.fileName),
    documentType: textOrNull(document.documentType) ?? '',
    sizeBytes: byteCount(document.sizeBytes),
    uploadedAt: textOrNull(document.uploadedAt) ?? '',
});

const uploadedDocumentsOf = (value: unknown) =>
    Object.entries(isRecord(value) ? value : {}).reduce<Record<string, KybUploadedDocument>>(
        (documents, [documentName, document]) =>
            isRecord(document)
                ? { ...documents, [documentName]: uploadedDocumentOf(document) }
                : documents,
        {}
    );

export const parseKybStatus = (data: unknown): KybStatus | null => {
    if (
        !isRecord(data) ||
        !isApplicationStatus(data.status) ||
        typeof data.editable !== 'boolean'
    ) {
        return null;
    }
    const details = isRecord(data.details) ? data.details : {};
    return {
        status: data.status,
        businessType: textOrNull(data.businessType),
        kybReference: textOrNull(data.kybReference),
        rejectionReason: textOrNull(data.rejectionReason),
        submittedAt: textOrNull(data.submittedAt),
        reviewedAt: textOrNull(data.reviewedAt),
        editable: data.editable,
        details: {
            basicInformation: savedValuesOf(details.basicInformation),
            businessDetails: savedValuesOf(details.businessDetails),
            address: savedValuesOf(details.address),
            bankDetails: savedValuesOf(details.bankDetails),
            documentDetails: savedValuesOf(details.documentDetails),
        },
        documents: uploadedDocumentsOf(data.documents),
        totalUsedBytes: byteCount(data.totalUsedBytes),
        maxTotalBytes: byteCount(data.maxTotalBytes),
    };
};
