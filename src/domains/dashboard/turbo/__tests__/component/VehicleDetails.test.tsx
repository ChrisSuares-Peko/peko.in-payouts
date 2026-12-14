import React from 'react';

import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { Provider } from 'react-redux';
import { BrowserRouter } from 'react-router-dom';
import configureStore from 'redux-mock-store';
import { vi, test, expect, describe, beforeEach } from 'vitest';

import VehicleDetails from '../../components/addVehicle/VehicleDetails';
import useDeleteFleet from '../../hooks/deleteFleet';
import useAddDocApi from '../../hooks/useAddDocApi';

const mockNavigate = vi.fn();
vi.mock('react-router-dom', async importOriginal => {
  const actual = (await importOriginal()) as typeof import('react-router-dom');
  return {
    ...actual,
    useNavigate: () => mockNavigate,
  };
});

vi.mock('../../hooks/deleteFleet');
vi.mock('../../hooks/useAddDocApi');
vi.mock('../../hooks/useSubmitQuoteApi', () => ({
  default: () => ({ submitQuoteApi: vi.fn(), loading: false }),
}));
vi.mock('../../hooks/useUpdateServiceDates', () => ({
  default: () => ({ updateServiceDatesApi: vi.fn(), loading: false }),
}));
vi.mock('../../hooks/useVehicleDocuments', () => ({
  default: () => ({ insuranceDoc: null, pucDoc: null, saveDoc: vi.fn() }),
}));
vi.mock('../../hooks/useRefreshVehicle', () => ({
  default: () => ({ refreshVehicle: vi.fn(), refreshingId: null }),
}));
// FASTag has its own fetch flow — not under test here.
vi.mock('../../components/addVehicle/FastagSection', () => ({
  default: () => <div data-testid="fastag-section" />,
}));
vi.mock('@components/molecular/modals/ConfirmationModal', () => ({
  default: ({ handleSubmit }: any) => (
    <button type="button" onClick={handleSubmit}>
      Confirm Delete
    </button>
  ),
}));

const mockStore = configureStore([]);

describe('VehicleDetails Component', () => {
  const mockDeleteApi = vi.fn(() => Promise.resolve(true));
  const mockAddDocApi = vi.fn(() => Promise.resolve(true));
  let store: any;

  beforeEach(() => {
    vi.clearAllMocks();
    store = mockStore({ reducer: { auth: { role: 'admin', id: 'user-1' } } });
    (useDeleteFleet as any).mockReturnValue({ deleteApi: mockDeleteApi });
    (useAddDocApi as any).mockReturnValue({ addDocApi: mockAddDocApi, loading: false });
  });

  const verifyRcResponseMock = {
    vehicleNumber: 'KL 39 G 1234',
    model: 'Swift VXI',
    fuelType: 'Petrol',
    regAuthority: 'Ernakulam RTO',
    regDate: '2020-10-10',
    insuranceValidUpto: '2030-10-10',
    pucValidUpto: '2030-10-10',
    rawData: {
      rc_expiry_date: '2030-10-10',
      owner_count: 2,
      class: 'LMV',
      body_type: 'Sedan',
      vehicle_colour: 'Red',
      pucc_number: 'PUC123',
      vehicle_cylinders_no: '4',
      unladen_weight: '920 KG',
      wheelbase: '2450 MM',
      vehicle_seat_capacity: '5',
      owner_father_name: 'Ravi',
      permit_valid_upto: '2032-10-10',
      non_use_status: 'No',
    },
    ownerName: 'Arun',
    presentAddress: 'Kochi, Kerala',
    permanentAddress: 'Calicut, Kerala',
    rcStatus: 'ACTIVE',
    blacklistStatus: false,
  };

  const setup = (props = {}) =>
    render(
      <Provider store={store}>
        <BrowserRouter>
          <VehicleDetails
            verifyRcResponse={verifyRcResponseMock}
            id="1"
            setRefresh={vi.fn()}
            inputParams={{}}
            {...props}
          />
        </BrowserRouter>
      </Provider>
    );

  test('renders vehicle number', () => {
    setup();
    expect(screen.getAllByText('KL 39 G 1234').length).toBeGreaterThan(0);
  });

  test('renders Registration & Tax section', () => {
    setup();
    expect(screen.getByText('Registration & Tax')).toBeInTheDocument();
  });

  test('shows delete button when id is present', () => {
    setup();
    expect(screen.getByRole('button', { name: /Delete Fleet/i })).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /Add Vehicle to Fleet/i })).not.toBeInTheDocument();
  });

  test('shows Add Vehicle to Fleet when the vehicle is not yet saved', () => {
    setup({ id: undefined });
    expect(screen.getByRole('button', { name: /Add Vehicle to Fleet/i })).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /Delete Fleet/i })).not.toBeInTheDocument();
  });

  test('deletes the vehicle after confirmation and returns to add vehicle', async () => {
    const setRefresh = vi.fn();
    setup({ setRefresh });

    fireEvent.click(screen.getByRole('button', { name: /Delete Fleet/i }));
    fireEvent.click(screen.getByText('Confirm Delete'));

    await waitFor(() => expect(mockDeleteApi).toHaveBeenCalledWith({ id: '1' }));
    await waitFor(() => expect(setRefresh).toHaveBeenCalledWith(true));
    expect(mockNavigate).toHaveBeenCalledWith(expect.stringContaining('add-vehicle'));
  });
});
