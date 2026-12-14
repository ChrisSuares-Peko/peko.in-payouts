import '@testing-library/jest-dom/vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import CtrlPayBoundary from '../../components/common/CtrlPayBoundary';
import WalletWorkspace from '../../components/WalletWorkspace';
import { GENERIC_ERROR_MESSAGE } from '../../utils/constants';

const crash = vi.hoisted(() => ({ dashboard: true, section: true }));

const Section = () => {
    if (crash.section) throw new Error('boom');
    return <span>Section content</span>;
};

vi.mock('../../components/dashboard/DashboardTab', () => ({
    default: () => {
        if (crash.dashboard)
            throw new TypeError("Cannot read properties of undefined (reading 'length')");
        return <span>Dashboard content</span>;
    },
}));
vi.mock('../../components/funds/FundsTab', () => ({ default: () => <span>Funds content</span> }));

beforeEach(() => {
    crash.dashboard = true;
    crash.section = true;
    vi.spyOn(console, 'error').mockImplementation(() => undefined);
    vi.spyOn(window, 'scrollTo').mockImplementation(() => undefined);
});

afterEach(() => {
    vi.restoreAllMocks();
});

describe('CtrlPayBoundary', () => {
    it('keeps a render crash inside the section and recovers on Try again', () => {
        const onReset = vi.fn();
        render(
            <>
                <span>Page header</span>
                <CtrlPayBoundary onReset={onReset}>
                    <Section />
                </CtrlPayBoundary>
            </>
        );

        expect(screen.getByText(GENERIC_ERROR_MESSAGE)).toBeInTheDocument();
        expect(screen.getByText('Page header')).toBeInTheDocument();

        crash.section = false;
        fireEvent.click(screen.getByRole('button', { name: 'Try again' }));

        expect(screen.getByText('Section content')).toBeInTheDocument();
        expect(onReset).toHaveBeenCalledTimes(1);
    });

    it('keeps the tabs usable when one tab crashes', () => {
        render(
            <MemoryRouter initialEntries={['/ctrlpay']}>
                <WalletWorkspace canManageTeam />
            </MemoryRouter>
        );

        expect(screen.getByText(GENERIC_ERROR_MESSAGE)).toBeInTheDocument();
        expect(screen.getByRole('tab', { name: 'Funds' })).toBeInTheDocument();

        fireEvent.click(screen.getByRole('tab', { name: 'Funds' }));

        expect(screen.getByText('Funds content')).toBeInTheDocument();
        expect(screen.queryByText(GENERIC_ERROR_MESSAGE)).not.toBeInTheDocument();
    });
});
