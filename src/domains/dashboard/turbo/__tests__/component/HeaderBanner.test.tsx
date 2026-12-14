/* eslint-disable react/button-has-type */
import React from 'react';

import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { describe, it, vi, beforeEach, afterEach, expect, Mock } from 'vitest';

import { paths } from '@src/routes/paths';

import HeaderBanner from '../../components/homepage/HeaderBanner';
import { useTurboQuota } from '../../hooks/useTurboQuota';

const navigateMock = vi.fn();
vi.mock('react-router-dom', () => ({
  useNavigate: () => navigateMock,
}));

const dispatchMock = vi.fn();
vi.mock('@src/hooks/store', () => ({
  useAppDispatch: () => dispatchMock,
}));

vi.mock('@src/slices/apiSlice', () => ({
  showToast: (payload: any) => ({ type: 'toast/show', payload }),
}));

vi.mock('../../hooks/useTurboQuota', () => ({
  useTurboQuota: vi.fn(),
}));

vi.mock('../../components/homepage/SwitchWeb', () => ({
  default: ({ handleChange, setIdentityNo }: any) => (
    <div data-testid="switch-plan">
      <button onClick={() => handleChange('DL')}>Switch to DL</button>
      <button onClick={() => setIdentityNo('ABC123')}>Set Identity</button>
    </div>
  ),
}));

const verifyApiMock = vi.fn().mockResolvedValue(null);
vi.mock('../../hooks/useVerifyApi', () => ({
  default: () => ({ verifyApi: verifyApiMock, loading: false }),
}));

describe('HeaderBanner Component', () => {
  const trackEvent = vi.fn();
  const defaultProps = {
    inputParams: { doc_identity_no: 'MH01AB1234', dob: '2000-01-01' },
    verifyRcResponse: null,
    verifyResponse: null,
  };

  beforeEach(() => {
    vi.clearAllMocks();
    // The search handler reads the global Moengage SDK, which jsdom doesn't define.
    vi.stubGlobal('Moengage', { track_event: trackEvent });
    (useTurboQuota as Mock).mockReturnValue({ exhausted: false, message: '' });
    verifyApiMock.mockResolvedValue(true);
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('renders correctly with RC tab by default', () => {
    render(<HeaderBanner {...defaultProps} />);
    expect(screen.getByText('Search Vehicle')).toBeInTheDocument();
    expect(screen.getByText('Registration Number')).toBeInTheDocument();
    expect(screen.getByPlaceholderText('Enter Registration Number')).toHaveValue('MH01AB1234');
    expect(screen.getByTestId('switch-plan')).toBeInTheDocument();
  });

  it('uppercases input and strips spaces/symbols when user types', () => {
    render(<HeaderBanner {...defaultProps} />);
    const input = screen.getByPlaceholderText('Enter Registration Number');
    fireEvent.change(input, { target: { value: 'mh 01-ab 5678' } });
    expect(input).toHaveValue('MH01AB5678');
  });

  it('calls verifyApi on Search click for RC and navigates to add vehicle', async () => {
    render(<HeaderBanner {...defaultProps} />);
    fireEvent.click(screen.getByRole('button', { name: 'Search' }));

    expect(verifyApiMock).toHaveBeenCalledWith({
      doc_identity_no: 'MH01AB1234',
      type: 'rc',
    });
    expect(trackEvent).toHaveBeenCalledWith('vehicle_search_initiated', {
      vehicle_number: 'MH01AB1234',
    });
    await waitFor(() => expect(navigateMock).toHaveBeenCalledWith(paths.turbo.addVehicle));
  });

  it('shows an error toast for an invalid registration number', () => {
    render(<HeaderBanner {...defaultProps} inputParams={{ doc_identity_no: 'XYZ123' }} />);
    fireEvent.click(screen.getByRole('button', { name: 'Search' }));

    expect(verifyApiMock).not.toHaveBeenCalled();
    expect(dispatchMock).toHaveBeenCalledWith({
      type: 'toast/show',
      payload: { description: 'Please enter a valid registration number', variant: 'error' },
    });
  });

  it('switches to the DL tab and requires a date of birth', () => {
    render(<HeaderBanner {...defaultProps} inputParams={{ doc_identity_no: '' }} />);
    fireEvent.click(screen.getByText('Switch to DL'));

    expect(screen.getByText('Search Driver')).toBeInTheDocument();
    const input = screen.getByPlaceholderText('Enter Driving License Number');
    fireEvent.change(input, { target: { value: 'KA0120198900984' } });
    fireEvent.click(screen.getByRole('button', { name: 'Search' }));

    expect(verifyApiMock).not.toHaveBeenCalled();
    expect(dispatchMock).toHaveBeenCalledWith({
      type: 'toast/show',
      payload: { description: 'Please select the date of birth', variant: 'error' },
    });
  });

  it('disables Search when the Turbo quota is exhausted', () => {
    (useTurboQuota as Mock).mockReturnValue({
      exhausted: true,
      message: "Your plan doesn't include Turbo searches.",
    });

    render(<HeaderBanner {...defaultProps} />);

    expect(screen.getByRole('button', { name: 'Search' })).toBeDisabled();
  });
});
