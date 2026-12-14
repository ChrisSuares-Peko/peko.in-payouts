import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { paths } from '@routes/paths';

import MyApplications from '../../pages/MyApplications';
import { updateApplicationData } from '../../slices/businessRegistrationSlice';
import { buildRegisterPath } from '../../utils/data';

const { dispatchMock, navigateMock, getApplicationsMock } = vi.hoisted(() => ({
    dispatchMock: vi.fn(),
    navigateMock: vi.fn(),
    getApplicationsMock: vi.fn(),
}));

vi.mock('@src/hooks/store', () => ({
    useAppSelector: (sel: (s: unknown) => unknown) =>
        sel({ reducer: { auth: { id: 5, role: 'corporate' }, businessRegistration: { currentApplication: {} } } }),
    useAppDispatch: () => dispatchMock,
}));

vi.mock('react-router-dom', async () => ({
    ...(await vi.importActual<typeof import('react-router-dom')>('react-router-dom')),
    useNavigate: () => navigateMock,
}));

vi.mock('../../api', () => ({ getApplications: getApplicationsMock }));

const DRAFT = {
    applicationId: 'BR-DRAFT',
    entityType: 'private_limited',
    status: 'PENDING',
    paymentStatus: 'PENDING',
    businessName: '',
    applicationData: { proposedNames: { first: 'Acme Labs' }, step: 0 },
    createdAt: '2026-05-01T10:00:00Z',
};
const PAID_DRAFT = {
    applicationId: 'BR-PAID',
    entityType: 'opc',
    status: 'PENDING',
    paymentStatus: 'COMPLETED',
    businessName: 'Solo Co',
    applicationData: { step: 2 },
    createdAt: '2026-05-02T10:00:00Z',
};
const SUBMITTED = {
    applicationId: 'BR-SUB',
    entityType: 'llp',
    status: 'SUBMITTED',
    paymentStatus: 'COMPLETED',
    businessName: 'Partners LLP',
    createdAt: '2026-05-03T10:00:00Z',
};
const REJECTED = {
    applicationId: 'BR-REJ',
    entityType: 'unknown_type',
    status: 'REJECTED',
    paymentStatus: 'COMPLETED',
    createdAt: '2026-05-04T10:00:00Z',
};

const rowOf = (appId: string) => screen.getByTitle(appId).parentElement as HTMLElement;

describe('MyApplications', () => {
    beforeEach(() => {
        dispatchMock.mockReset();
        navigateMock.mockReset();
        getApplicationsMock.mockReset();
    });

    it('fetches the applications list for the current user', async () => {
        getApplicationsMock.mockResolvedValue({ applications: [] });
        render(<MyApplications />);
        await waitFor(() =>
            expect(getApplicationsMock).toHaveBeenCalledWith({ userId: 5, userType: 'corporate', limit: 50 })
        );
    });

    it('maps status to badge labels and step labels, with entity / proposed-name fallbacks', async () => {
        getApplicationsMock.mockResolvedValue({ applications: [DRAFT, PAID_DRAFT, SUBMITTED, REJECTED] });
        render(<MyApplications />);
        await screen.findByTitle('BR-DRAFT');

        const draft = within(rowOf('BR-DRAFT'));
        expect(draft.getByText('Incompleted')).toBeInTheDocument();
        expect(draft.getByText('Private Limited Company Registration')).toBeInTheDocument();
        expect(draft.getByText('Acme Labs')).toBeInTheDocument();
        expect(draft.getByText('Basic Information')).toBeInTheDocument();
        expect(draft.getByRole('button', { name: /continue application/i })).toBeInTheDocument();

        const paid = within(rowOf('BR-PAID'));
        expect(paid.getByText('Solo Co')).toBeInTheDocument();
        expect(paid.getByText('Shareholding')).toBeInTheDocument();

        const submitted = within(rowOf('BR-SUB'));
        expect(submitted.getByText('Completed')).toBeInTheDocument();
        expect(submitted.getByRole('button', { name: /view status/i })).toBeInTheDocument();

        const rejected = within(rowOf('BR-REJ'));
        expect(rejected.getByText('Rejected')).toBeInTheDocument();
        expect(rejected.getByText('unknown_type')).toBeInTheDocument();
        expect(rejected.getAllByText('—').length).toBeGreaterThan(0);
    });

    it('resuming an unpaid draft seeds the store and navigates to the form without status', async () => {
        getApplicationsMock.mockResolvedValue({ applications: [DRAFT] });
        render(<MyApplications />);
        fireEvent.click(await screen.findByRole('button', { name: /continue application/i }));

        expect(dispatchMock).toHaveBeenCalledWith(
            updateApplicationData({
                proposedNames: { first: 'Acme Labs' },
                step: 0,
                entityType: 'private_limited' as never,
                applicationId: 'BR-DRAFT',
                paymentCompleted: false,
            })
        );
        expect(navigateMock).toHaveBeenCalledWith(
            buildRegisterPath('private_limited', { applicationId: 'BR-DRAFT' })
        );
    });

    it('resuming a paid draft marks paymentCompleted and passes status=success', async () => {
        getApplicationsMock.mockResolvedValue({ applications: [PAID_DRAFT] });
        render(<MyApplications />);
        fireEvent.click(await screen.findByRole('button', { name: /continue application/i }));

        expect(dispatchMock).toHaveBeenCalledWith(
            updateApplicationData({
                step: 2,
                entityType: 'opc' as never,
                applicationId: 'BR-PAID',
                paymentCompleted: true,
            })
        );
        expect(navigateMock).toHaveBeenCalledWith(
            buildRegisterPath('opc', { applicationId: 'BR-PAID', status: 'success' })
        );
    });

    it('opening a submitted application goes to tracking with the applicationId in state', async () => {
        getApplicationsMock.mockResolvedValue({ applications: [SUBMITTED] });
        render(<MyApplications />);
        fireEvent.click(await screen.findByRole('button', { name: /view status/i }));

        expect(dispatchMock).not.toHaveBeenCalled();
        expect(navigateMock).toHaveBeenCalledWith(
            `${paths.businessRegistration.index}/${paths.businessRegistration.tracking}`,
            { state: { applicationId: 'BR-SUB' } }
        );
    });

    it('filters rows by Incompleted / Completed status', async () => {
        getApplicationsMock.mockResolvedValue({ applications: [DRAFT, SUBMITTED, REJECTED] });
        render(<MyApplications />);
        await screen.findByTitle('BR-DRAFT');

        fireEvent.mouseDown(screen.getByRole('combobox'));
        fireEvent.click(screen.getAllByText('Completed').at(-1) as HTMLElement);
        await waitFor(() => expect(screen.queryByTitle('BR-DRAFT')).not.toBeInTheDocument());
        expect(screen.getByTitle('BR-SUB')).toBeInTheDocument();
        expect(screen.getByTitle('BR-REJ')).toBeInTheDocument();

        fireEvent.mouseDown(screen.getByRole('combobox'));
        fireEvent.click(screen.getAllByText('Incompleted').at(-1) as HTMLElement);
        await waitFor(() => expect(screen.queryByTitle('BR-SUB')).not.toBeInTheDocument());
        expect(screen.getByTitle('BR-DRAFT')).toBeInTheDocument();
    });

    it('shows the empty state with a start CTA when there are no applications', async () => {
        getApplicationsMock.mockResolvedValue(false);
        render(<MyApplications />);
        expect(await screen.findByText('No applications yet')).toBeInTheDocument();
        fireEvent.click(screen.getByRole('button', { name: /start a registration/i }));
        expect(navigateMock).toHaveBeenCalledWith(
            `${paths.businessRegistration.index}/${paths.businessRegistration.form}`
        );
    });

    it('shows the filtered empty state without a CTA when no rows match', async () => {
        getApplicationsMock.mockResolvedValue({ applications: [SUBMITTED] });
        render(<MyApplications />);
        await screen.findByTitle('BR-SUB');
        fireEvent.mouseDown(screen.getByRole('combobox'));
        fireEvent.click(screen.getAllByText('Incompleted').at(-1) as HTMLElement);
        expect(await screen.findByText('No applications match this status')).toBeInTheDocument();
        expect(screen.queryByRole('button', { name: /start a registration/i })).not.toBeInTheDocument();
    });
});
