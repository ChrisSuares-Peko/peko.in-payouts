import { useEffect, useState } from 'react';

import { useAppDispatch } from '@src/hooks/store';
import { showToast } from '@src/slices/apiSlice';

import { PersonKycDocument, getPeopleKycApi, uploadPeopleKycDocumentApi } from '../apis/peopleKyc';
import { DscDocumentRow } from '../components/dsc/DscDocumentRows';
import { individualDocumentGroups, resolveGroups } from '../utils/dscDocuments';
import { IdentityPath } from '../utils/dscForm';

interface Params {
    userId: number;
    role: string;
    applicationRowId: number | null;
    peopleId: string;
    path: IdentityPath;
}

const isUploaded = (doc: PersonKycDocument) => Boolean(doc.fileName || doc.docLink);

// DSC Individual doc §10 / Company doc §7 — the person's KYC papers, held on their IndiaFilings
// people record (so files uploaded earlier still count). Either-or groups are resolved here, not
// in the shared people-KYC module, which every govt service branch carries unchanged.
export default function useDscPersonDocuments({ userId, role, applicationRowId, peopleId, path }: Params) {
    const dispatch = useAppDispatch();
    const [checklist, setChecklist] = useState<PersonKycDocument[]>([]);
    const [isLoading, setIsLoading] = useState(false);
    const [uploading, setUploading] = useState<Record<string, boolean>>({});
    const [errors, setErrors] = useState<Record<string, string>>({});

    const reload = async () => {
        if (!applicationRowId || !peopleId) {
            setChecklist([]);
            return;
        }
        setIsLoading(true);
        setChecklist((await getPeopleKycApi(userId, role, applicationRowId, peopleId)) ?? []);
        setIsLoading(false);
    };

    useEffect(() => {
        reload();
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [applicationRowId, peopleId]);

    const groups = resolveGroups(individualDocumentGroups(path), checklist, (doc) => doc.documentType, isUploaded);

    const handleUpload = (doc: PersonKycDocument, file: File) => {
        if (!applicationRowId || !peopleId) return;
        const key = String(doc.documentNid);
        const reader = new FileReader();
        reader.onload = async () => {
            if (typeof reader.result !== 'string') return;
            setUploading((prev) => ({ ...prev, [key]: true }));
            const isDone = await uploadPeopleKycDocumentApi(userId, role, {
                applicationRowId,
                peopleId,
                documentNid: doc.documentNid,
                fileBase64: reader.result.split(',')[1],
                fileName: file.name,
            });
            setUploading((prev) => ({ ...prev, [key]: false }));
            if (!isDone) return;
            setChecklist((prev) => prev.map((d) => (d === doc ? { ...d, fileName: file.name } : d)));
            setErrors({});
            dispatch(showToast({ description: `${doc.documentType} uploaded successfully.`, variant: 'success' }));
        };
        reader.readAsDataURL(file);
    };

    // Marks every unsatisfied group and reports whether all are in.
    const checkUploaded = (): boolean => {
        const missing = groups.filter((g) => !g.isSatisfied);
        setErrors(missing.reduce<Record<string, string>>((acc, g) => ({ ...acc, [g.group.key]: `Please upload the ${g.group.label}` }), {}));
        return missing.length === 0;
    };

    const rows: DscDocumentRow[] = groups.flatMap(({ group, shown }) =>
        shown.map((doc, i) => ({
            key: String(doc.documentNid),
            label: doc.documentType,
            isRequired: true,
            fileName: doc.fileName ?? (doc.docLink ? 'Uploaded' : undefined),
            isUploading: uploading[String(doc.documentNid)],
            error: i === 0 ? errors[group.key] : undefined,
            onFileSelect: (file: File) => handleUpload(doc, file),
        }))
    );
    // Required papers their checklist doesn't offer, so they can't be uploaded from here.
    const unavailable = groups.filter((g) => g.shown.length === 0).map((g) => g.group.label);

    return { groups, rows, unavailable, isLoading, uploading, errors, handleUpload, checkUploaded, reload };
}
