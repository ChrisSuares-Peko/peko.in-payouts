import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { Provider } from 'react-redux';
import { MemoryRouter } from 'react-router-dom';
import configureStore from 'redux-mock-store';
import { describe, it, expect, vi, beforeEach } from 'vitest';

import { paths } from '@src/routes/paths';

import UploadForm from '../../../components/uploadPage/UploadForm';

const mockNavigate = vi.fn();

vi.mock('react-router-dom', async () => {
    const actual = await vi.importActual('react-router-dom');
    return {
        ...actual,
        useNavigate: () => mockNavigate,
    };
});

// UploadForm computes its own availability gate from these hooks (they hit the API)
vi.mock('../../../hooks/useGetESignCount', () => ({
    default: vi.fn(() => ({ count: 0, isLoading: false, setRefresh: vi.fn() })),
}));

vi.mock('@src/hooks/useSubscriptionAddons', () => ({
    default: vi.fn(() => ({ addonData: { maxLimit: 10 }, isLoading: false })),
}));

const mockStore = configureStore();

describe('UploadForm Component', () => {
    let store: ReturnType<typeof mockStore>;

    beforeEach(() => {
        vi.clearAllMocks();
        store = mockStore({
            reducer: {
                user: { roleName: 'admin' },
                auth: { role: 'user', id: '123' },
            },
        });

        store.dispatch = vi.fn();
    });

    it('renders the upload form correctly', () => {
        render(
            <Provider store={store}>
                <MemoryRouter>
                    <UploadForm eSignAvailable />
                </MemoryRouter>
            </Provider>
        );

        expect(screen.getByText(/Click or drag file to this area to upload/i)).toBeInTheDocument();
        expect(screen.getByText(/Upload the document in PDF format/i)).toBeInTheDocument();
    });

    it('allows uploading a valid PDF file', async () => {
        const file = new File(['dummy content'], 'test.pdf', { type: 'application/pdf' });

        const { container } = render(
            <Provider store={store}>
                <MemoryRouter>
                    <UploadForm eSignAvailable />
                </MemoryRouter>
            </Provider>
        );

        // Find the hidden input inside the upload component
        const fileInput = container.querySelector('input[type="file"]');
        expect(fileInput).not.toBeNull();

        // Fire event on the hidden input
        fireEvent.change(fileInput!, { target: { files: [file] } });

        await waitFor(() => {
            expect(store.dispatch).toHaveBeenCalledWith(
                expect.objectContaining({
                    type: 'eSignDoc/setESignDocData',
                    payload: expect.objectContaining({
                        docket_title: 'test',
                        isDisabled: false,
                    }),
                })
            );
        });
        expect(mockNavigate).toHaveBeenCalledWith(`${paths.dashboard.eSign}/${paths.eSign.viewPage}`);
    });

    it('shows an error when uploading a non-PDF file', async () => {
        const file = new File(['dummy content'], 'test.txt', { type: 'text/plain' });

        const { container } = render(
            <Provider store={store}>
                <MemoryRouter>
                    <UploadForm eSignAvailable />
                </MemoryRouter>
            </Provider>
        );

        const fileInput = container.querySelector('input[type="file"]');
        fireEvent.change(fileInput!, { target: { files: [file] } });

        await waitFor(() => {
            expect(store.dispatch).toHaveBeenCalledWith(
                expect.objectContaining({
                    payload: expect.objectContaining({
                        description: 'You can only upload PDF files.',
                    }),
                })
            );
        });
    });

    it('shows an error when uploading a file larger than 20MB', async () => {
        const largeFile = new File([new ArrayBuffer(21 * 1024 * 1024)], 'large.pdf', {
            type: 'application/pdf',
        });

        const { container } = render(
            <Provider store={store}>
                <MemoryRouter>
                    <UploadForm eSignAvailable />
                </MemoryRouter>
            </Provider>
        );

        const fileInput = container.querySelector('input[type="file"]');
        fireEvent.change(fileInput!, { target: { files: [largeFile] } });

        await waitFor(() => {
            expect(store.dispatch).toHaveBeenCalledWith(
                expect.objectContaining({
                    payload: expect.objectContaining({
                        description: 'File must be smaller than 20 MB.',
                    }),
                })
            );
        });
    });

    it('blocks upload when the eSign limit has been reached', async () => {
        const file = new File(['dummy content'], 'test.pdf', { type: 'application/pdf' });

        const { container } = render(
            <Provider store={store}>
                <MemoryRouter>
                    <UploadForm eSignAvailable={false} />
                </MemoryRouter>
            </Provider>
        );

        const fileInput = container.querySelector('input[type="file"]');
        fireEvent.change(fileInput!, { target: { files: [file] } });

        await waitFor(() => {
            expect(store.dispatch).toHaveBeenCalledWith(
                expect.objectContaining({
                    payload: expect.objectContaining({
                        description:
                            "You've used all 10 eSign requests. Purchase an add-on or upgrade to continue.",
                        variant: 'error',
                    }),
                })
            );
        });
        expect(mockNavigate).not.toHaveBeenCalled();
    });
});
