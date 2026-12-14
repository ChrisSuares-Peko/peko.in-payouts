import { Dispatch, SetStateAction, useEffect, useState } from 'react';

import { useAppDispatch } from '@src/hooks/store';
import { showToast } from '@src/slices/apiSlice';

import { VendorServiceDocument, getVendorServiceDocumentsApi, uploadVendorServiceDocumentApi } from '../apis';
import { Service } from '../types';
import { UploadedServiceDocument } from '../types/peopleKyc';
import { companyDocumentGroups, resolveGroups } from '../utils/dscDocuments';

interface Params {
    userId: number;
    role: string;
    selectedService: Service | null;
    // Company papers are configured on the service the paid plan's engagement opens under, not on
    // the catalog service that lists every DSC plan; falls back to the latter when unknown.
    engagementServiceId: number | null;
    applicationRowId: number | null;
    entityType: string;
    uploadedDocuments: Record<string, UploadedServiceDocument>;
    setUploadedDocuments: Dispatch<SetStateAction<Record<string, UploadedServiceDocument>>>;
}

// DSC Company doc §7 — every configured company paper is listed (Figure 3); only the entity's
// set, with Bank Statement / GST as an either-or pair, is required before filing.
export default function useDscCompanyDocuments({
    userId,
    role,
    selectedService,
    engagementServiceId,
    applicationRowId,
    entityType,
    uploadedDocuments,
    setUploadedDocuments,
}: Params) {
    const dispatch = useAppDispatch();
    const [vendorDocuments, setVendorDocuments] = useState<VendorServiceDocument[]>([]);
    const [isLoading, setIsLoading] = useState(false);
    const [uploading, setUploading] = useState<Record<string, boolean>>({});
    const [errors, setErrors] = useState<Record<string, string>>({});

    // Doc §7.4: Refresh re-reads the configured company documents too.
    const documentServiceId = engagementServiceId ?? selectedService?.serviceId;

    const reload = async () => {
        if (documentServiceId == null) return;
        setIsLoading(true);
        setVendorDocuments(await getVendorServiceDocumentsApi(userId, role, documentServiceId));
        setIsLoading(false);
    };

    useEffect(() => {
        reload();
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [documentServiceId]);

    const isUploaded = (doc: VendorServiceDocument) => Boolean(uploadedDocuments[String(doc.document_Nid)]);
    const groups = resolveGroups(companyDocumentGroups(entityType), vendorDocuments, (doc) => doc.doc_name, isUploaded);
    const groupKeyOf = (doc: VendorServiceDocument) =>
        groups.find((g) => g.group.matchers.some((matcher) => matcher.test(doc.doc_name.trim())))?.group.key;

    const handleUpload = (doc: VendorServiceDocument, file: File) => {
        if (!applicationRowId || !selectedService?.accessKey) return;
        const nid = String(doc.document_Nid);
        const reader = new FileReader();
        reader.onload = async () => {
            if (typeof reader.result !== 'string') return;
            setUploading((prev) => ({ ...prev, [nid]: true }));
            const uploaded = await uploadVendorServiceDocumentApi(
                userId,
                role,
                selectedService.accessKey,
                applicationRowId,
                doc.document_Nid,
                doc.doc_name,
                reader.result.split(',')[1],
                file.name
            );
            setUploading((prev) => ({ ...prev, [nid]: false }));
            if (!uploaded) {
                dispatch(showToast({ description: `Unable to upload ${doc.doc_name}. Please try again.`, variant: 'error' }));
                return;
            }
            setUploadedDocuments((prev) => ({ ...prev, [nid]: { fileUrl: uploaded.fileUrl, fileName: file.name, docName: doc.doc_name } }));
            setErrors({});
            dispatch(showToast({ description: `${doc.doc_name} uploaded successfully.`, variant: 'success' }));
        };
        reader.readAsDataURL(file);
    };

    const checkUploaded = (): boolean => {
        // Only papers IndiaFilings lists for the service can be uploaded, so only those are required.
        const missing = groups.filter((g) => g.shown.length > 0 && !g.isSatisfied);
        setErrors(missing.reduce<Record<string, string>>((acc, g) => ({ ...acc, [g.group.key]: `Please upload the ${g.group.label}` }), {}));
        return missing.length === 0;
    };

    return { vendorDocuments, groups, groupKeyOf, isLoading, uploading, errors, handleUpload, checkUploaded, reload };
}
