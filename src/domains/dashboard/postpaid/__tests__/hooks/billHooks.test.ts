import { renderHook, waitFor } from '@testing-library/react';
import { saveAs } from 'file-saver';
import { beforeEach, describe, expect, it, Mock, vi } from 'vitest';

import { useAppSelector } from '@src/hooks/store';

import { getAddresses } from '../../../profile/api/address';
import { getCompanyInfo } from '../../../profile/api/companyInfo';
import {
    downloadPostpaidStatementPdf,
    getPostpaidBill,
    getPostpaidBills,
    getPostpaidStatement,
} from '../../api/postpaidApi';
import useBilledTo from '../../hooks/useBilledTo';
import usePostpaidBill from '../../hooks/usePostpaidBill';
import usePostpaidBills from '../../hooks/usePostpaidBills';
import usePostpaidStatement from '../../hooks/usePostpaidStatement';
import useStatementPdf from '../../hooks/useStatementPdf';

vi.mock('@src/hooks/store', () => ({ useAppSelector: vi.fn(), useAppDispatch: vi.fn() }));

vi.mock('../../api/postpaidApi', () => ({
    getPostpaidBills: vi.fn(),
    getPostpaidBill: vi.fn(),
    getPostpaidStatement: vi.fn(),
    downloadPostpaidStatementPdf: vi.fn(),
}));

vi.mock('file-saver', () => ({ saveAs: vi.fn() }));

vi.mock('../../../profile/api/companyInfo', () => ({ getCompanyInfo: vi.fn() }));
vi.mock('../../../profile/api/address', () => ({ getAddresses: vi.fn() }));

const ctx = { userType: 'corporate', userId: 11 };

beforeEach(() => {
    vi.clearAllMocks();
    (useAppSelector as unknown as Mock).mockImplementation((selector: any) =>
        selector({
            reducer: {
                auth: { role: 'corporate', id: 11 },
                user: { user: { companyName: 'Acme' } },
            },
        })
    );
});

describe('useStatementPdf', () => {
    it('saves the statement pdf named by month', async () => {
        const blob = new Blob(['%PDF-1.7'], { type: 'application/pdf' });
        (downloadPostpaidStatementPdf as unknown as Mock).mockResolvedValue(blob);
        const { result } = renderHook(() => useStatementPdf('2026-11'));

        await result.current.download();

        expect(downloadPostpaidStatementPdf).toHaveBeenCalledWith(ctx, '2026-11');
        expect(saveAs).toHaveBeenCalledWith(blob, 'Peko Postpaid statement 2026-11.pdf');
        await waitFor(() => expect(result.current.isDownloading).toBe(false));
    });

    it('saves nothing when the download fails', async () => {
        (downloadPostpaidStatementPdf as unknown as Mock).mockResolvedValue(false);
        const { result } = renderHook(() => useStatementPdf('2026-11'));

        await result.current.download();

        expect(saveAs).not.toHaveBeenCalled();
    });
});

describe('usePostpaidBills', () => {
    it('pages the bills with the year and search filters', async () => {
        (getPostpaidBills as unknown as Mock).mockResolvedValue({
            count: 1,
            rows: [{ billMonth: '2026-11' }],
        });
        const query = { year: '2026', q: '', page: 1, itemsPerPage: 10 };

        const { result } = renderHook(() => usePostpaidBills(query));

        await waitFor(() => expect(result.current.isLoading).toBe(false));
        expect(getPostpaidBills).toHaveBeenCalledWith(ctx, query);
        expect(result.current.rows).toEqual([{ billMonth: '2026-11' }]);
        expect(result.current.count).toBe(1);
    });
});

describe('usePostpaidBill and usePostpaidStatement', () => {
    it('load one bill and its statement by month and flag failures', async () => {
        (getPostpaidBill as unknown as Mock).mockResolvedValue({ id: '9' });
        (getPostpaidStatement as unknown as Mock).mockResolvedValue(false);

        const bill = renderHook(() => usePostpaidBill('2026-11'));
        const statement = renderHook(() => usePostpaidStatement('2026-11'));

        await waitFor(() => expect(bill.result.current.isLoading).toBe(false));
        await waitFor(() => expect(statement.result.current.isLoading).toBe(false));
        expect(getPostpaidBill).toHaveBeenCalledWith(ctx, '2026-11');
        expect(getPostpaidStatement).toHaveBeenCalledWith(ctx, '2026-11');
        expect(bill.result.current.bill).toEqual({ id: '9' });
        expect(bill.result.current.loadFailed).toBe(false);
        expect(statement.result.current.statement).toBeNull();
        expect(statement.result.current.loadFailed).toBe(true);
    });
});

describe('useBilledTo', () => {
    it('builds the billed-to block from the session company and the profile', async () => {
        (getCompanyInfo as unknown as Mock).mockResolvedValue({
            gstNumber: ' 29ABCDE1234F1Z5 ',
            panNumber: 'X',
        });
        (getAddresses as unknown as Mock).mockResolvedValue({
            addressDetails: [
                {
                    default: 0,
                    addressLine1: 'Other',
                    addressLine2: '',
                    city: 'Pune',
                    state: 'MH',
                    pincode: '411001',
                },
                {
                    default: 1,
                    addressLine1: '12 MG Road',
                    addressLine2: 'Floor 3',
                    city: 'Bengaluru',
                    state: 'Karnataka',
                    pincode: '560001',
                },
            ],
        });

        const { result } = renderHook(() => useBilledTo('Fallback'));

        await waitFor(() => expect(result.current.isLoading).toBe(false));
        expect(result.current.billedTo).toEqual({
            name: 'Acme',
            addressLines: ['12 MG Road, Floor 3', 'Bengaluru, Karnataka, 560001'],
            gstin: '29ABCDE1234F1Z5',
        });
    });

    it('falls back to the statement name and empty lines when the profile calls fail', async () => {
        (useAppSelector as unknown as Mock).mockImplementation((selector: any) =>
            selector({ reducer: { auth: { role: 'corporate', id: 11 }, user: { user: {} } } })
        );
        (getCompanyInfo as unknown as Mock).mockResolvedValue(false);
        (getAddresses as unknown as Mock).mockResolvedValue(false);

        const { result } = renderHook(() => useBilledTo('Acme Pvt Ltd'));

        await waitFor(() => expect(result.current.isLoading).toBe(false));
        expect(result.current.billedTo).toEqual({
            name: 'Acme Pvt Ltd',
            addressLines: [],
            gstin: null,
        });
    });
});
