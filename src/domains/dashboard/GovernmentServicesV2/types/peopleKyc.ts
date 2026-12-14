import { PersonKycDocument } from '../apis/peopleKyc';

export interface KycPerson {
    peopleId: string;
    name: string;
    documents: PersonKycDocument[];
}

// A vendor Service Document already uploaded on the application (saved under the draft's
// vendorServiceDocuments / objectionDocuments key).
export interface UploadedServiceDocument {
    fileUrl: string | null;
    fileName: string;
    docName: string | null;
}
