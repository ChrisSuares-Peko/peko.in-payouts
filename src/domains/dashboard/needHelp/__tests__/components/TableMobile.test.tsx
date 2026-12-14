import { render, screen, fireEvent } from '@testing-library/react';
import dayjs from 'dayjs';
import { BrowserRouter } from 'react-router-dom';
import { vi, describe, it, expect, beforeEach } from 'vitest';

import TableMobile from '../../components/TableMobile';

const downloadDocument = vi.fn();

vi.mock('@src/hooks/useFileDownloader', () => ({
    default: vi.fn(() => ({ downloadDocument, isLoading: false })),
}));

const SCREENSHOT_URL =
    'https://firebasestorage.googleapis.com/v0/b/peko/o/screenshot.png?alt=media';

const mockTicket = {
    date: dayjs().toISOString(),
    status: 'RESOLVED',
    module: 'Support',
    ticketId: 123,
    issueType: 'Bug',
    description: 'Payment stuck in processing',
    screenshotImage: SCREENSHOT_URL,
    id: 1,
    view: '',
};

const renderTicket = (ticket = mockTicket) =>
    render(
        <BrowserRouter>
            <TableMobile ticket={ticket} />
        </BrowserRouter>
    );

const expand = () => fireEvent.click(screen.getByRole('img', { name: /right/i }));

describe('TableMobile Component', () => {
    beforeEach(() => {
        vi.clearAllMocks();
    });

    it('renders ticket details correctly', () => {
        renderTicket();

        expect(screen.getByText(dayjs(mockTicket.date).format('DD-MM-YYYY'))).toBeInTheDocument();
        expect(screen.getByText(mockTicket.module)).toBeInTheDocument();
        expect(screen.getByText(mockTicket.status)).toBeInTheDocument();
    });

    it('toggles more details when clicking arrow icon', () => {
        renderTicket();

        expand();

        expect(screen.getByText(/Ticket ID/i)).toBeInTheDocument();
        expect(screen.getByText(/Issue Type/i)).toBeInTheDocument();
        expect(screen.getByText('Bug')).toBeInTheDocument();
        expect(screen.getByText(/Issue Details/i)).toBeInTheDocument();
        expect(screen.getByText('Payment stuck in processing')).toBeInTheDocument();
    });

    it('opens the attached screenshot from the details', () => {
        renderTicket();

        expand();
        fireEvent.click(screen.getByRole('button', { name: 'View' }));

        expect(downloadDocument).toHaveBeenCalledWith(SCREENSHOT_URL);
    });

    it('disables the view button when no screenshot was attached', () => {
        renderTicket({ ...mockTicket, screenshotImage: '' });

        expand();

        expect(screen.getByRole('button', { name: 'View' })).toBeDisabled();
    });
});
