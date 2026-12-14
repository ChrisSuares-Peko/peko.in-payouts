import { render, screen, fireEvent } from '@testing-library/react';
import { Provider } from 'react-redux';
import { BrowserRouter } from 'react-router-dom';
import configureStore from 'redux-mock-store';
import { describe, it, expect, vi, beforeEach } from 'vitest';

import Tickets from '../../components/Tickets';

const mockStore = configureStore();
const initialStore = {
    reducer: {
        auth: {
            role: 'admin',
            id: 123,
        },
        support: {
            moduleDetails: [
                { label: 'Module1', value: 'module1' },
                { label: 'CTRLPay', value: 'CTRLPay' },
            ],
            issueDetails: [{ label: 'Issue1', value: 'issue1' }],
        },
    },
};

const SCREENSHOT_URL =
    'https://firebasestorage.googleapis.com/v0/b/peko/o/screenshot.png?alt=media';
const downloadDocument = vi.fn();

// ✅ Mock useAppSelector
vi.mock('@src/hooks/store', async importOriginal => {
    const actual = (await importOriginal()) as any;
    return {
        ...actual,
        useAppSelector: vi.fn(selector => selector(initialStore)),
    };
});

vi.mock('@src/hooks/useFileDownloader', () => ({
    default: vi.fn(() => ({ downloadDocument, isLoading: false })),
}));

// ✅ Mock API Hooks
vi.mock('../../hooks/useTicketListingApi', () => ({
    useTicketListingApi: vi.fn(() => ({
        data: [
            {
                id: 'TKT001',
                date: '2024-06-15T12:00:00Z',
                ticketId: '31138000011967402',
                issueType: 'Bug',
                module: 'Module1',
                description: '<p>Issue details here</p>',
                status: 'HOLD',
                screenshotImage: SCREENSHOT_URL,
            },
            {
                id: 'TKT002',
                date: '2024-06-16T12:00:00Z',
                ticketId: '1111112345670042',
                issueType: 'Query',
                module: 'Payroll',
                description: '<p>No screenshot</p>',
                status: 'PENDING',
                screenshotImage: '',
            },
        ],
        count: 2,
        isLoading: false,
        getTicketList: vi.fn(),
    })),
}));

vi.mock('../../hooks/useFilter', async importOriginal => {
    const actual = (await importOriginal()) as any;
    return {
        ...actual,
        useFilter: vi.fn(() => ({
            handleChangeModule: vi.fn(),
            handlePageChange: vi.fn(),
            handleDateChange: vi.fn(),
            handleFromChange: vi.fn(),
            handleToChange: vi.fn(),
        })),
    };
});

vi.mock('../../hooks/useModuleApi', () => ({
    useGetModuleListingType: vi.fn(() => ({
        moduleTypes: [{ value: 'module1', label: 'Module 1' }],
        isLoading: false,
    })),
}));

vi.mock('../../hooks/useIssueTypeApi', () => ({
    useGetIssueListingType: vi.fn(() => ({
        isLoading: false,
    })),
}));

// Stand-in for the ticket form modal so the test can assert it opens/closes
vi.mock('../../components/CustomModal', () => ({
    default: ({ open, closeModal }: { open: boolean; closeModal: () => void }) =>
        open ? (
            <div data-testid="raise-ticket-modal">
                <button type="button" onClick={closeModal}>
                    close-modal
                </button>
            </div>
        ) : null,
}));

describe('Tickets Component', () => {
    let store: any;
    let mockSetShouldRefreshTickets: any;

    beforeEach(() => {
        vi.clearAllMocks();
        store = mockStore(initialStore);
        mockSetShouldRefreshTickets = vi.fn();
    });

    const renderComponent = () =>
        render(
            <Provider store={store}>
                <BrowserRouter>
                    <Tickets
                        shouldRefreshTickets={false}
                        setShouldRefreshTickets={mockSetShouldRefreshTickets}
                    />
                </BrowserRouter>
            </Provider>
        );

    it('renders the component correctly', () => {
        renderComponent();

        expect(screen.getByText('Tickets')).toBeInTheDocument();
        expect(screen.getByRole('button', { name: /raise a ticket/i })).toBeInTheDocument();
        expect(screen.getByText('Bug')).toBeInTheDocument();
        expect(screen.getByText('Module1')).toBeInTheDocument();
    });

    it('opens the modal when "Raise a Ticket" button is clicked', async () => {
        renderComponent();

        expect(screen.queryByTestId('raise-ticket-modal')).not.toBeInTheDocument();

        const button = screen.getByRole('button', { name: /raise a ticket/i });
        fireEvent.click(button);

        expect(screen.getByTestId('raise-ticket-modal')).toBeInTheDocument();

        // Closing the modal hides it again
        fireEvent.click(screen.getByText('close-modal'));
        expect(screen.queryByTestId('raise-ticket-modal')).not.toBeInTheDocument();
    });

    it('displays correct data in the table', () => {
        renderComponent();

        expect(screen.getByText('31138000011967402')).toBeInTheDocument();
        expect(screen.getByText('Bug')).toBeInTheDocument();
        expect(screen.getByText('Module1')).toBeInTheDocument();
    });

    it('shows each ticket status as it is stored, including tickets on hold in Zoho Desk', () => {
        renderComponent();

        expect(screen.getByText('HOLD')).toBeInTheDocument();
        expect(screen.getByText('PENDING')).toBeInTheDocument();
    });

    it('opens the attached screenshot from the view column', () => {
        renderComponent();

        fireEvent.click(
            screen.getByRole('button', { name: 'View screenshot for ticket 31138000011967402' })
        );

        expect(downloadDocument).toHaveBeenCalledWith(SCREENSHOT_URL);
    });

    it('offers no view link for a ticket without a screenshot', () => {
        renderComponent();

        expect(screen.getByRole('img', { name: 'No screenshot attached' })).toBeInTheDocument();
        expect(
            screen.queryByRole('button', { name: 'View screenshot for ticket 1111112345670042' })
        ).not.toBeInTheDocument();
    });
});
