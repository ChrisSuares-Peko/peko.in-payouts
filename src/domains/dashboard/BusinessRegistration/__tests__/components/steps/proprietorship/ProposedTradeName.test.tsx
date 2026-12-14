import { fireEvent, screen, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { checkBusinessName } from '../../../../api';
import ProposedTradeName from '../../../../components/steps/proprietorship/ProposedTradeName';
import { EntityType } from '../../../../types';
import { renderWithFormik } from '../formikHarness';

const { dispatchMock, state } = vi.hoisted(() => ({
    dispatchMock: vi.fn(),
    state: { reducer: { auth: { id: 1, role: 'corporate' }, businessRegistration: {} } },
}));

vi.mock('@src/hooks/store', () => ({
    useAppSelector: (sel: (s: unknown) => unknown) => sel(state),
    useAppDispatch: () => dispatchMock,
}));

vi.mock('../../../../api', () => ({ checkBusinessName: vi.fn() }));

const checkMock = vi.mocked(checkBusinessName);

const checkButton = () => screen.getByRole('button', { name: /Check Availability/ });

const lastToast = () => dispatchMock.mock.calls.at(-1)?.[0]?.payload;

describe('ProposedTradeName', () => {
    beforeEach(() => {
        checkMock.mockReset();
        dispatchMock.mockClear();
    });

    it('checks every entered choice with its full legal name (suffix not double-appended)', async () => {
        checkMock.mockResolvedValue({ entity: [] });
        renderWithFormik(<ProposedTradeName />, {
            entityType: EntityType.PRIVATE_LIMITED,
            proposedNames: { first: 'Acme', second: 'Acme Tech Private Limited', third: '  ', fourth: '' },
        });
        fireEvent.click(checkButton());
        await waitFor(() => expect(dispatchMock).toHaveBeenCalled());
        expect(checkMock).toHaveBeenCalledTimes(2);
        expect(checkMock).toHaveBeenCalledWith({ userId: 1, userType: 'corporate', name: 'Acme Private Limited' });
        expect(checkMock).toHaveBeenCalledWith({
            userId: 1,
            userType: 'corporate',
            name: 'Acme Tech Private Limited',
        });
    });

    it('reports the number of similar names per choice across response shapes', async () => {
        checkMock
            .mockResolvedValueOnce({ entity: [{}, {}] }) // v4 array
            .mockResolvedValueOnce({ entity: { name: 'X' } }) // v4 single object
            .mockResolvedValueOnce({ data: [] }) // legacy shape, no matches
            .mockResolvedValueOnce([{}, {}, {}]); // legacy bare array
        renderWithFormik(<ProposedTradeName />, {
            entityType: EntityType.LLP,
            proposedNames: { first: 'One', second: 'Two', third: 'Three', fourth: 'Four' },
        });
        fireEvent.click(checkButton());
        await waitFor(() => expect(dispatchMock).toHaveBeenCalled());
        expect(lastToast()).toEqual({
            variant: 'success',
            description: [
                '“One LLP”: 2 similar names found on MCA',
                '“Two LLP”: 1 similar name found on MCA',
                '“Three LLP”: no similar names found',
                '“Four LLP”: 3 similar names found on MCA',
            ].join(' • '),
        });
    });

    it('marks the toast as an error when any check fails', async () => {
        checkMock.mockResolvedValueOnce({ entity: [] }).mockResolvedValueOnce(false);
        renderWithFormik(<ProposedTradeName />, {
            entityType: EntityType.OPC,
            proposedNames: { first: 'Solo', second: 'Solo Two' },
        });
        fireEvent.click(checkButton());
        await waitFor(() => expect(dispatchMock).toHaveBeenCalled());
        expect(lastToast()).toEqual({
            variant: 'error',
            description:
                '“Solo (OPC) Private Limited”: no similar names found • “Solo Two (OPC) Private Limited”: could not check',
        });
    });

    it('keeps the check disabled until a first choice is entered', () => {
        renderWithFormik(<ProposedTradeName />, {
            entityType: EntityType.PRIVATE_LIMITED,
            proposedNames: { first: '   ', second: 'Backup' },
        });
        expect(checkButton()).toBeDisabled();
        fireEvent.click(checkButton());
        expect(checkMock).not.toHaveBeenCalled();
        expect(screen.getByText('Enter the first-choice name to check availability')).toBeInTheDocument();
    });

    it('proprietorship: one name + one alternate, no MCA check, no state field', () => {
        renderWithFormik(<ProposedTradeName />, {
            entityType: EntityType.PROPRIETORSHIP,
            proposedNames: { first: 'Shop' },
        });
        expect(screen.getByText('Proposed Name')).toBeInTheDocument();
        expect(screen.getByText('Alternate Name (optional)')).toBeInTheDocument();
        expect(screen.queryByText('Third choice (optional)')).not.toBeInTheDocument();
        expect(screen.queryByRole('button', { name: /Check Availability/ })).not.toBeInTheDocument();
        expect(screen.queryByText('State')).not.toBeInTheDocument();
    });

    it('partnership: a single firm name, no MCA check, state of registration', () => {
        renderWithFormik(<ProposedTradeName />, {
            entityType: EntityType.PARTNERSHIP,
            proposedNames: { first: 'Firm' },
        });
        expect(screen.getByText('Firm name')).toBeInTheDocument();
        expect(screen.queryByText(/Second choice|Alternate Name/)).not.toBeInTheDocument();
        expect(screen.queryByRole('button', { name: /Check Availability/ })).not.toBeInTheDocument();
        expect(screen.getByText('State of Registration')).toBeInTheDocument();
    });
});
