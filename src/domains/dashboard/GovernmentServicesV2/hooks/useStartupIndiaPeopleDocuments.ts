import { useEffect, useState } from 'react';

import { useFormikContext } from 'formik';

import { useAppDispatch } from '@src/hooks/store';
import { showToast } from '@src/slices/apiSlice';

import { StartupIndiaApplicationData } from './useStartupIndiaApplicationData';
import { PersonKycDocument, getStartupIndiaPeopleKycApi, uploadStartupIndiaPeopleDocumentApi } from '../apis/startupIndia';
import { StartupIndiaFormValues } from '../types/startupIndia';
import { FORM_1_STEP, requiredPersonDocuments } from '../utils/startupIndiaForm';
import { directorDisplayName, directorOptionValue } from '../utils/vendorDirector';

export interface KycPerson {
    peopleId: string;
    name: string;
    documents: PersonKycDocument[];
}

const docKey = (peopleId: string, doc: PersonKycDocument) => `${peopleId}:${doc.documentNid}`;

// KYC papers for the selected Authorized Person only (IndiaFilings, 27-11 — overrides doc §8's every-director rule).
export default function useStartupIndiaPeopleDocuments(data: StartupIndiaApplicationData) {
    const dispatch = useAppDispatch();
    const { values } = useFormikContext<StartupIndiaFormValues>();
    const { userId, role, applicationRowId, currentStep, directors } = data;
    const [people, setPeople] = useState<KycPerson[]>([]);
    const [isLoading, setIsLoading] = useState(false);
    const [uploading, setUploading] = useState<Record<string, boolean>>({});
    const [errors, setErrors] = useState<Record<string, string>>({});

    const kycDirectors = directors
        .map((director, index) => ({ director, peopleId: directorOptionValue(director, index) }))
        .filter(
            ({ director, peopleId }) =>
                peopleId === values.authorizedPersonId && Boolean(director.people_id ?? director.id)
        );
    const kycDirectorsKey = kycDirectors.map(({ peopleId }) => peopleId).join(',');
    const isPastForm1 = currentStep !== FORM_1_STEP;

    useEffect(() => {
        if (!isPastForm1 || !applicationRowId) return undefined;
        let active = true;
        setIsLoading(true);
        Promise.all(
            kycDirectors.map(async ({ director, peopleId }) => {
                const checklist = await getStartupIndiaPeopleKycApi(userId, role, applicationRowId, peopleId);
                return {
                    peopleId,
                    name: directorDisplayName(director),
                    documents: requiredPersonDocuments(checklist ?? [], director),
                };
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
    }, [isPastForm1, applicationRowId, kycDirectorsKey]);

    const handleUpload = (peopleId: string, doc: PersonKycDocument, file: File) => {
        if (!applicationRowId) return;
        const key = docKey(peopleId, doc);
        const reader = new FileReader();
        reader.onload = async () => {
            if (typeof reader.result !== 'string') return;
            setUploading((prev) => ({ ...prev, [key]: true }));
            const isUploaded = await uploadStartupIndiaPeopleDocumentApi(userId, role, {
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

    // IndiaFilings can't delete a KYC paper: this frees the field for a replacement upload.
    const removeDocument = (peopleId: string, doc: PersonKycDocument) =>
        setPeople((prev) =>
            prev.map((person) =>
                person.peopleId !== peopleId
                    ? person
                    : { ...person, documents: person.documents.map((d) => (d === doc ? { ...d, fileName: null, docLink: null } : d)) }
            )
        );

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

    return { people, isLoading, uploading, errors, docKey, handleUpload, removeDocument, checkUploaded };
}

export type StartupIndiaPeopleDocuments = ReturnType<typeof useStartupIndiaPeopleDocuments>;
