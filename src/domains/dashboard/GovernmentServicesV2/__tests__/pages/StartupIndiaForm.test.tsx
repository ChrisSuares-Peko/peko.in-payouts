import { render, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it, Mock, vi } from 'vitest';

import { paths } from '@src/routes/paths';

import useStartupIndiaApplicationData from '../../hooks/useStartupIndiaApplicationData';
import StartupIndiaForm from '../../pages/StartupIndiaForm';
import { Service } from '../../types';
import { EMPTY_STARTUP_INDIA_VALUES } from '../../utils/startupIndiaForm';

vi.mock('../../hooks/useStartupIndiaApplicationData', () => ({ default: vi.fn() }));

vi.mock('../../components/StepProgress', () => ({ default: () => <div data-testid="step-progress" /> }));

vi.mock('../../components/startupIndia/StartupIndiaFormBody', () => ({
    default: () => <div data-testid="form-body" />,
}));

const mockService = { id: 50, serviceId: 500, name: 'Startup India', accessKey: 'govt_startup_india' } as Service;
const mockNavigate = vi.fn();

const mockHook = (overrides: Record<string, unknown> = {}) => {
    (useStartupIndiaApplicationData as Mock).mockReturnValue({
        selectedService: mockService,
        isFetchingService: false,
        hasCheckedDraft: true,
        isFiled: false,
        currentStep: 0,
        navigate: mockNavigate,
        applicationRowId: 7,
        engagementId: 'ENG-1',
        businessName: 'Acme Pvt Ltd',
        initialValues: EMPTY_STARTUP_INDIA_VALUES,
        ...overrides,
    });
};

describe('StartupIndiaForm', () => {
    beforeEach(() => {
        vi.clearAllMocks();
        mockHook();
    });

    it('renders the form once the service and draft are ready', () => {
        render(<StartupIndiaForm />);
        expect(screen.getByTestId('form-body')).toBeInTheDocument();
        expect(mockNavigate).not.toHaveBeenCalled();
    });

    it('redirects to explore when the service cannot be resolved', () => {
        mockHook({ selectedService: null });
        render(<StartupIndiaForm />);
        expect(mockNavigate).toHaveBeenCalledWith(`${paths.dashboard.governmentServices}/explore`);
        expect(screen.queryByTestId('form-body')).not.toBeInTheDocument();
    });

    it('waits while the service is still being fetched', () => {
        mockHook({ selectedService: null, isFetchingService: true });
        render(<StartupIndiaForm />);
        expect(mockNavigate).not.toHaveBeenCalled();
    });

    it('waits for the draft check', () => {
        mockHook({ hasCheckedDraft: false });
        render(<StartupIndiaForm />);
        expect(screen.queryByTestId('form-body')).not.toBeInTheDocument();
    });

    it('sends a filed application to its tracking page', () => {
        mockHook({ isFiled: true });
        render(<StartupIndiaForm />);

        expect(mockNavigate).toHaveBeenCalledWith(`${paths.dashboard.governmentServices}/${paths.governmentServices.tracking}`, {
            replace: true,
            state: {
                application: expect.objectContaining({
                    id: 7,
                    applicationId: null,
                    engagementId: 'ENG-1',
                    status: 'COMPLETED',
                    serviceName: 'Startup India',
                    legalBusinessName: 'Acme Pvt Ltd',
                }),
            },
        });
    });
});
