import { screen, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { getDocumentChecklist, getServiceDocuments } from '../../../../api';
import DocumentsStep from '../../../../components/steps/proprietorship/DocumentsStep';
import { EntityType } from '../../../../types';
import { renderWithFormik } from '../formikHarness';

const { state } = vi.hoisted(() => ({
    state: { reducer: { auth: { id: 3, role: 'corporate' }, businessRegistration: {} } },
}));

vi.mock('@src/hooks/store', () => ({
    useAppSelector: (sel: (s: unknown) => unknown) => sel(state),
    useAppDispatch: () => vi.fn(),
}));

vi.mock('../../../../api', () => ({
    getDocumentChecklist: vi.fn(),
    getServiceDocuments: vi.fn(),
}));

vi.mock('../../../../components/FileUploadField', () => ({
    default: ({ name, label }: { name: string; label: string }) => <div data-testid={name}>{label}</div>,
}));
vi.mock('../../../../components/steps/proprietorship/DirectorDocuments', () => ({
    default: () => <div data-testid="director-documents" />,
}));

const checklistMock = vi.mocked(getDocumentChecklist);
const serviceMock = vi.mocked(getServiceDocuments);

const progressBar = () =>
    document.querySelector('.bg-brandColor.transition-all') as HTMLElement;

// NOTE: the service-document / checklist lists are module-level caches in
// utils/proprietorDocuments, so the "lists loaded" tests run last.
describe('DocumentsStep', () => {
    beforeEach(() => {
        checklistMock.mockReset().mockResolvedValue(false);
        serviceMock.mockReset().mockResolvedValue(false);
    });

    it('fetches the director checklist and the entity’s service documents once', async () => {
        renderWithFormik(<DocumentsStep />, { entityType: EntityType.PROPRIETORSHIP });
        await waitFor(() =>
            expect(serviceMock).toHaveBeenCalledWith({
                userId: 3,
                userType: 'corporate',
                entityType: 'proprietorship',
            })
        );
        expect(checklistMock).toHaveBeenCalledWith({ userId: 3, userType: 'corporate', role: 'director' });
        expect(serviceMock).toHaveBeenCalledTimes(1);
    });

    it('proprietorship: counts only business documents and hides person KYC', () => {
        renderWithFormik(<DocumentsStep />, {
            entityType: EntityType.PROPRIETORSHIP,
            documents: { service: { utilityBill: 'bill.pdf' } },
        });
        // Fallback list: NOC, Utility Bill, Rent/Lease Deed.
        expect(screen.getByText('1 of 3 documents uploaded')).toBeInTheDocument();
        expect(progressBar().style.width).toBe('33%');
        expect(screen.queryByTestId('director-documents')).not.toBeInTheDocument();
    });

    it('Private Limited: adds each promoter’s required KYC docs (PAN + photo for Indians) to the total', () => {
        renderWithFormik(<DocumentsStep />, {
            entityType: EntityType.PRIVATE_LIMITED,
            directors: [{ nationality: 'indian' }, { nationality: 'indian' }],
            documents: {
                service: { utilityBill: 'bill.pdf' },
                directors: [{ panCard: 'pan.pdf', photo: 'me.jpg' }, {}],
            },
        });
        // 3 service + 2 × (PAN Card + Passport Photo) = 7; 3 uploaded → 43%.
        expect(screen.getByText('3 of 7 documents uploaded')).toBeInTheDocument();
        expect(progressBar().style.width).toBe('43%');
        expect(screen.getByText('Promoter KYC Documents')).toBeInTheDocument();
        expect(screen.getByTestId('director-documents')).toBeInTheDocument();
    });

    it('a foreign promoter needs a Passport instead of PAN', () => {
        renderWithFormik(<DocumentsStep />, {
            entityType: EntityType.PRIVATE_LIMITED,
            directors: [{ nationality: 'foreign' }],
            documents: { directors: [{ passport: 'pp.pdf', panCard: 'ignored.pdf' }] },
        });
        // 3 service + Passport + Passport Photo = 5; only the passport counts.
        expect(screen.getByText('1 of 5 documents uploaded')).toBeInTheDocument();
        expect(progressBar().style.width).toBe('20%');
    });

    it('shows 0% when nothing is uploaded', () => {
        renderWithFormik(<DocumentsStep />, { entityType: EntityType.PROPRIETORSHIP, documents: {} });
        expect(screen.getByText('0 of 3 documents uploaded')).toBeInTheDocument();
        expect(progressBar().style.width).toBe('0%');
    });

    it('renders the vendor service-document list once loaded (MOA/AOA excluded) and recounts', async () => {
        serviceMock.mockResolvedValue({
            serviceId: 's1',
            documents: [
                { doc_name: 'Utility Bill', ledgers_document_id: 11 },
                { doc_name: 'MOA Subscriber Sheet', ledgers_document_id: 54 },
                { doc_name: 'Rent Agreement', ledgers_document_id: 12 },
            ],
        } as never);
        renderWithFormik(<DocumentsStep />, {
            entityType: EntityType.PROPRIETORSHIP,
            documents: { service: { utilityBill: 'bill.pdf' } },
        });
        await waitFor(() => expect(screen.getByText('1 of 2 documents uploaded')).toBeInTheDocument());
        expect(screen.getByTestId('documents.service.rentAgreement')).toHaveTextContent('Rent Agreement');
        expect(screen.queryByText('MOA Subscriber Sheet')).not.toBeInTheDocument();
        expect(progressBar().style.width).toBe('50%');
    });
});
