import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import ChooseStructure from '../../pages/ChooseStructure';
import { clearCurrentApplication, updateApplicationData } from '../../slices/businessRegistrationSlice';
import { EntityType } from '../../types';
import { buildRegisterPath } from '../../utils/data';

const { dispatchMock, navigateMock, getCatalogMock } = vi.hoisted(() => ({
    dispatchMock: vi.fn(),
    navigateMock: vi.fn(),
    getCatalogMock: vi.fn(),
}));

vi.mock('@src/hooks/store', () => ({
    useAppSelector: (sel: (s: unknown) => unknown) =>
        sel({
            reducer: {
                auth: { id: 3, role: 'corporate' },
                businessRegistration: { currentApplication: { applicationId: 'OLD' } },
            },
        }),
    useAppDispatch: () => dispatchMock,
}));

vi.mock('react-router-dom', async () => ({
    ...(await vi.importActual<typeof import('react-router-dom')>('react-router-dom')),
    useNavigate: () => navigateMock,
}));

vi.mock('../../api', () => ({ getCatalog: getCatalogMock }));

const CATALOG = {
    data: [
        { id: 1, service_id: '6', service_name: 'Proprietorship', price: 2999, status: true, sortOrder: 2 },
        { id: 2, service_id: '1', service_name: 'Private Limited Company', price: 9999, status: true, sortOrder: 1 },
        { id: 3, service_id: '3', service_name: 'LLP', price: 7999, status: false },
    ],
};

describe('ChooseStructure', () => {
    beforeEach(() => {
        dispatchMock.mockReset();
        navigateMock.mockReset();
        getCatalogMock.mockReset();
    });

    it('loads the catalog and renders only active structures in sortOrder', async () => {
        getCatalogMock.mockResolvedValue(CATALOG);
        render(<ChooseStructure />);
        expect(getCatalogMock).toHaveBeenCalledWith({ userId: 3, userType: 'corporate' });

        await screen.findByText('Proprietorship Registration');
        const titles = screen
            .getAllByText(/Registration$/)
            .map(el => el.textContent)
            .filter(t => /Proprietorship|Private Limited|Limited Liability/.test(t ?? ''));
        expect(titles).toEqual(['Private Limited Company Registration', 'Proprietorship Registration']);
        expect(screen.queryByText(/Limited Liability Partnership/)).not.toBeInTheDocument();
        expect(screen.getByText('₹2,999')).toBeInTheDocument();
    });

    it('shows the empty state with Retry when the catalog fails, and refetches on Retry', async () => {
        getCatalogMock.mockResolvedValueOnce(false).mockResolvedValueOnce(CATALOG);
        render(<ChooseStructure />);
        expect(
            await screen.findByText("We couldn't load the business structures right now. Please try again.")
        ).toBeInTheDocument();

        fireEvent.click(screen.getByRole('button', { name: /retry/i }));
        expect(await screen.findByText('Proprietorship Registration')).toBeInTheDocument();
        expect(getCatalogMock).toHaveBeenCalledTimes(2);
    });

    it('shows the empty state when the catalog has no active BR rows', async () => {
        getCatalogMock.mockResolvedValue({ data: [] });
        render(<ChooseStructure />);
        expect(await screen.findByRole('button', { name: /retry/i })).toBeInTheDocument();
    });

    it('choosing a structure clears the current application, sets entityType and navigates', async () => {
        getCatalogMock.mockResolvedValue(CATALOG);
        render(<ChooseStructure />);
        fireEvent.click(await screen.findByText('Proprietorship Registration'));

        await waitFor(() => expect(navigateMock).toHaveBeenCalledWith(buildRegisterPath(EntityType.PROPRIETORSHIP)));
        expect(dispatchMock.mock.calls.map(c => c[0])).toEqual([
            clearCurrentApplication(),
            updateApplicationData({ entityType: EntityType.PROPRIETORSHIP }),
        ]);
    });
});
