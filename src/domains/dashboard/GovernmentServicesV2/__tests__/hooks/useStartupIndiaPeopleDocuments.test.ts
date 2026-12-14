import { act, renderHook, waitFor } from '@testing-library/react';
import { useFormikContext } from 'formik';
import { beforeEach, describe, expect, it, Mock, vi } from 'vitest';

import { VendorDirector } from '../../apis';
import { PersonKycDocument, getStartupIndiaPeopleKycApi, uploadStartupIndiaPeopleDocumentApi } from '../../apis/startupIndia';
import { StartupIndiaApplicationData } from '../../hooks/useStartupIndiaApplicationData';
import useStartupIndiaPeopleDocuments from '../../hooks/useStartupIndiaPeopleDocuments';

const mockDispatch = vi.fn();

vi.mock('formik', () => ({ useFormikContext: vi.fn() }));

vi.mock('@src/hooks/store', () => ({
    useAppDispatch: () => mockDispatch,
}));

vi.mock('@src/slices/apiSlice', () => ({
    showToast: (payload: unknown) => ({ type: 'api/showToast', payload }),
}));

vi.mock('../../apis/startupIndia', () => ({
    getStartupIndiaPeopleKycApi: vi.fn(),
    uploadStartupIndiaPeopleDocumentApi: vi.fn(),
}));

const directors: VendorDirector[] = [
    { people_id: 'P-1', first_name: 'John', last_name: 'Doe', citizenship: 'Indian' },
    { people_id: 'P-2', first_name: 'Asha' },
];

const kyc = (documentType: string, mandatory: number, fileName: string | null = null): PersonKycDocument => ({
    documentType,
    mandatory,
    documentNid: documentType === 'PAN' ? 1 : 2,
    fileName,
    docLink: null,
});

const makeData = (overrides: Partial<StartupIndiaApplicationData> = {}) =>
    ({ userId: 1, role: 'corporate', applicationRowId: 7, currentStep: 1, directors, ...overrides }) as unknown as StartupIndiaApplicationData;

const setup = (data = makeData(), authorizedPersonId = 'P-1') => {
    (useFormikContext as Mock).mockReturnValue({ values: { authorizedPersonId } });
    return renderHook(() => useStartupIndiaPeopleDocuments(data));
};

describe('useStartupIndiaPeopleDocuments', () => {
    beforeEach(() => {
        vi.clearAllMocks();
        (getStartupIndiaPeopleKycApi as Mock).mockResolvedValue([kyc('PAN', 1), kyc('Photo', 1), kyc('Bank Statement', 0)]);
        (uploadStartupIndiaPeopleDocumentApi as Mock).mockResolvedValue(true);
    });

    it('loads only the authorized person, filtered to required papers', async () => {
        const { result } = setup();

        await waitFor(() => expect(result.current.people).toHaveLength(1));
        expect(getStartupIndiaPeopleKycApi).toHaveBeenCalledTimes(1);
        expect(getStartupIndiaPeopleKycApi).toHaveBeenCalledWith(1, 'corporate', 7, 'P-1');
        expect(result.current.people[0]).toEqual({
            peopleId: 'P-1',
            name: 'John Doe',
            documents: [kyc('PAN', 1), kyc('Photo', 1)],
        });
        expect(result.current.isLoading).toBe(false);
    });

    it('does not load on Form 1', () => {
        setup(makeData({ currentStep: 0 }));
        expect(getStartupIndiaPeopleKycApi).not.toHaveBeenCalled();
    });

    it('does not load without an application row', () => {
        setup(makeData({ applicationRowId: null }));
        expect(getStartupIndiaPeopleKycApi).not.toHaveBeenCalled();
    });

    it('skips a selected person with no vendor id', async () => {
        const { result } = setup(makeData({ directors: [{ first_name: 'Ghost' }] }), 'director-0');

        await waitFor(() => expect(result.current.isLoading).toBe(false));
        expect(getStartupIndiaPeopleKycApi).not.toHaveBeenCalled();
        expect(result.current.people).toEqual([]);
    });

    it('treats a failed checklist as no required papers', async () => {
        (getStartupIndiaPeopleKycApi as Mock).mockResolvedValue(null);
        const { result } = setup();

        await waitFor(() => expect(result.current.people).toHaveLength(1));
        expect(result.current.people[0].documents).toEqual([]);
    });

    it('builds the document key from person and nid', () => {
        expect(setup(makeData({ currentStep: 0 })).result.current.docKey('P-1', kyc('PAN', 1))).toBe('P-1:1');
    });

    describe('checkUploaded', () => {
        it('flags every missing paper', async () => {
            const { result } = setup();
            await waitFor(() => expect(result.current.people).toHaveLength(1));

            let isComplete = true;
            act(() => {
                isComplete = result.current.checkUploaded();
            });

            expect(isComplete).toBe(false);
            expect(result.current.errors).toEqual({ 'P-1:1': 'Please upload the PAN', 'P-1:2': 'Please upload the Photo' });
        });

        it('passes when every paper has a file name or link', async () => {
            (getStartupIndiaPeopleKycApi as Mock).mockResolvedValue([kyc('PAN', 1, 'pan.pdf'), { ...kyc('Photo', 1), docLink: 'https://x' }]);
            const { result } = setup();
            await waitFor(() => expect(result.current.people).toHaveLength(1));

            let isComplete = false;
            act(() => {
                isComplete = result.current.checkUploaded();
            });

            expect(isComplete).toBe(true);
            expect(result.current.errors).toEqual({});
        });
    });

    describe('handleUpload', () => {
        const file = new File(['%PDF'], 'pan.pdf', { type: 'application/pdf' });

        it('uploads, marks the paper and clears its error', async () => {
            const { result } = setup();
            await waitFor(() => expect(result.current.people).toHaveLength(1));
            act(() => {
                result.current.checkUploaded();
            });
            const pan = result.current.people[0].documents[0];

            act(() => result.current.handleUpload('P-1', pan, file));

            await waitFor(() => expect(result.current.people[0].documents[0].fileName).toBe('pan.pdf'));
            expect(uploadStartupIndiaPeopleDocumentApi).toHaveBeenCalledWith(1, 'corporate', {
                applicationRowId: 7,
                peopleId: 'P-1',
                documentNid: 1,
                fileBase64: expect.any(String),
                fileName: 'pan.pdf',
            });
            expect(result.current.errors).toEqual({ 'P-1:2': 'Please upload the Photo' });
            expect(result.current.uploading).toEqual({ 'P-1:1': false });
            expect(mockDispatch).toHaveBeenCalledWith({
                type: 'api/showToast',
                payload: { description: 'PAN uploaded successfully.', variant: 'success' },
            });
        });

        it('leaves the paper missing when the upload fails', async () => {
            (uploadStartupIndiaPeopleDocumentApi as Mock).mockResolvedValue(false);
            const { result } = setup();
            await waitFor(() => expect(result.current.people).toHaveLength(1));

            act(() => result.current.handleUpload('P-1', result.current.people[0].documents[0], file));

            await waitFor(() => expect(result.current.uploading).toEqual({ 'P-1:1': false }));
            expect(result.current.people[0].documents[0].fileName).toBeNull();
            expect(mockDispatch).not.toHaveBeenCalled();
        });
    });

    it('frees a paper for re-upload on remove', async () => {
        (getStartupIndiaPeopleKycApi as Mock).mockResolvedValue([{ ...kyc('PAN', 1, 'pan.pdf'), docLink: 'https://x' }]);
        const { result } = setup();
        await waitFor(() => expect(result.current.people).toHaveLength(1));

        act(() => result.current.removeDocument('P-1', result.current.people[0].documents[0]));

        expect(result.current.people[0].documents[0]).toEqual(expect.objectContaining({ fileName: null, docLink: null }));
    });
});
