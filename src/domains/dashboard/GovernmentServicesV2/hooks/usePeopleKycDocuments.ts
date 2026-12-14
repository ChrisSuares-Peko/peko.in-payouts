import { useEffect, useState } from 'react';

import { useAppDispatch } from '@src/hooks/store';
import { showToast } from '@src/slices/apiSlice';

import { VendorDirector } from '../apis';
import { PersonKycDocument, getPeopleKycApi, uploadPeopleKycDocumentApi } from '../apis/peopleKyc';
import { KycPerson } from '../types/peopleKyc';
import { directorDisplayName, directorOptionValue } from '../utils/vendorDirector';

interface UsePeopleKycDocumentsParams {
    userId: number;
    role: string;
    applicationRowId: number | null;
    directors: VendorDirector[];
    // False until the step that shows the documents is reached.
    isEnabled: boolean;
    // Which people need KYC, and which of their checklist papers are required — per service.
    isKycPerson: (director: VendorDirector) => boolean;
    requiredDocuments: (checklist: PersonKycDocument[], director: VendorDirector) => PersonKycDocument[];
    // Extra inputs requiredDocuments depends on (e.g. entity type), so the list reloads when they change.
    rulesKey?: string;
}

const docKey = (peopleId: string, doc: PersonKycDocument) => `${peopleId}:${doc.documentNid}`;

// Person KYC papers for a filing: loads each person's vendor checklist (with what's already
// uploaded), uploads one paper at a time, and reports what's missing.
export default function usePeopleKycDocuments({
    userId,
    role,
    applicationRowId,
    directors,
    isEnabled,
    isKycPerson,
    requiredDocuments,
    rulesKey = '',
}: UsePeopleKycDocumentsParams) {
    const dispatch = useAppDispatch();
    const [people, setPeople] = useState<KycPerson[]>([]);
    const [isLoading, setIsLoading] = useState(false);
    const [uploading, setUploading] = useState<Record<string, boolean>>({});
    const [errors, setErrors] = useState<Record<string, string>>({});

    const kycDirectors = directors
        .map((director, index) => ({ director, peopleId: directorOptionValue(director, index) }))
        .filter(({ director }) => isKycPerson(director) && Boolean(director.people_id ?? director.id));
    const kycDirectorsKey = kycDirectors.map(({ peopleId }) => peopleId).join(',');

    useEffect(() => {
        if (!isEnabled || !applicationRowId) return undefined;
        let active = true;
        setIsLoading(true);
        Promise.all(
            kycDirectors.map(async ({ director, peopleId }) => {
                const checklist = await getPeopleKycApi(userId, role, applicationRowId, peopleId);
                return { peopleId, name: directorDisplayName(director), documents: requiredDocuments(checklist ?? [], director) };
            })
        ).then((rows) => {
            if (!active) return;
            setPeople(rows);
            setIsLoading(false);
        });
        return () => {
            active = false;
        };
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [isEnabled, applicationRowId, kycDirectorsKey, rulesKey]);

    const handleUpload = (peopleId: string, doc: PersonKycDocument, file: File) => {
        if (!applicationRowId) return;
        const key = docKey(peopleId, doc);
        const reader = new FileReader();
        reader.onload = async () => {
            if (typeof reader.result !== 'string') return;
            setUploading((prev) => ({ ...prev, [key]: true }));
            const isUploaded = await uploadPeopleKycDocumentApi(userId, role, {
                applicationRowId,
                peopleId,
                documentNid: doc.documentNid,
                fileBase64: reader.result.split(',')[1],
                fileName: file.name,
            });
            setUploading((prev) => ({ ...prev, [key]: false }));
            if (!isUploaded) return;
            setErrors((prev) => {
                const next = { ...prev };
                delete next[key];
                return next;
            });
            setPeople((prev) =>
                prev.map((person) =>
                    person.peopleId !== peopleId
                        ? person
                        : { ...person, documents: person.documents.map((d) => (d === doc ? { ...d, fileName: file.name } : d)) }
                )
            );
            dispatch(showToast({ description: `${doc.documentType} uploaded successfully.`, variant: 'success' }));
        };
        reader.readAsDataURL(file);
    };

    // Marks every missing paper and reports whether all are in.
    const checkUploaded = (): boolean => {
        const missing: Record<string, string> = {};
        people.forEach((person) =>
            person.documents.forEach((doc) => {
                if (!doc.fileName && !doc.docLink) missing[docKey(person.peopleId, doc)] = `Please upload the ${doc.documentType}`;
            })
        );
        setErrors(missing);
        return Object.keys(missing).length === 0;
    };

    return { people, isLoading, uploading, errors, docKey, handleUpload, checkUploaded };
}

export type PeopleKycDocuments = ReturnType<typeof usePeopleKycDocuments>;
