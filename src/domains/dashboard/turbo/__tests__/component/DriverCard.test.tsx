import React from 'react';

import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { Provider } from 'react-redux';
import configureStore from 'redux-mock-store';
import { vi, describe, expect, it, beforeEach } from 'vitest';

import DriverCard from '../../components/driverProfile/DriverCard';

const assignApiMock = vi.fn();
const setRefreshMock = vi.fn();
const setVehicleIdMock = vi.fn();

vi.mock('../../hooks/useManageFleet', () => ({
  default: () => ({
    details: [
      { vehicleId: 'V001', model: 'Tata Ace' },
      { vehicleId: 'V002', model: 'Mahindra Bolero' },
    ],
    assignApi: assignApiMock,
  }),
}));

vi.mock('../../components/addDriver/LicenseDetails', () => ({
  default: ({ item }: any) => (
    <div data-testid="license-item">
      {item.label}: {item.value}
    </div>
  ),
}));

vi.mock('../../assets/userImage.png', () => ({
  default: 'mock-image-path',
}));

const mockStore = configureStore([]);

describe('DriverCard Component', () => {
  let store: any;

  beforeEach(() => {
    vi.clearAllMocks();
    store = mockStore({});
  });

  const verifyResponseMock = {
    id: 'D001',
    name: 'JOHN DOE',
    fatherName: 'richard doe',
    dob: '1990-02-10',
    dlNumber: 'dl123456',
    verificationStatus: 'Valid',
    dateOfIssue: '2015-01-01',
    permanentAddress: 'Delhi, India',
    rawData: {
      dl_validity: {
        non_transport: { from: '2020-01-01', to: '2030-01-01' },
      },
      details_of_driving_licence: {
        address_list: [{ split_address: { state: [['DELHI']] } }],
      },
    },
  };

  const setup = (props = {}) =>
    render(
      <Provider store={store}>
        <DriverCard
          verifyResponse={verifyResponseMock}
          id="D001"
          setRefresh={setRefreshMock}
          setVehicleId={setVehicleIdMock}
          {...props}
        />
      </Provider>
    );

  it('renders basic driver info', () => {
    setup();

    expect(screen.getByText('Basic Driver Information')).toBeInTheDocument();
    // Names are title-cased for display.
    expect(screen.getByText('John Doe')).toBeInTheDocument();
    expect(screen.getByText('Richard Doe')).toBeInTheDocument();
    expect(screen.getByText("Father's Name")).toBeInTheDocument();
    expect(screen.getByText('License Details')).toBeInTheDocument();
  });

  it('renders license details', () => {
    setup();

    expect(screen.getByText('DL Number: DL123456')).toBeInTheDocument();
    expect(screen.getByText('Valid Till: 2030-01-01')).toBeInTheDocument();
    expect(screen.getByText('State of Issue: Delhi')).toBeInTheDocument();
  });

  it('renders vehicle assignment dropdown when id is provided', () => {
    setup();

    expect(screen.getByText('Select Vehicle')).toBeInTheDocument();
  });

  it('calls assignApi and setRefresh when selecting a vehicle', async () => {
    assignApiMock.mockResolvedValue(true);
    setup();

    fireEvent.mouseDown(screen.getByRole('combobox'));
    fireEvent.click(await screen.findByText('Tata Ace'));

    await waitFor(() =>
      expect(assignApiMock).toHaveBeenCalledWith({
        driverId: 'D001',
        vehicleId: 'V001',
        reassign: true,
      })
    );
    expect(setVehicleIdMock).toHaveBeenCalledWith('V001');
    await waitFor(() => expect(setRefreshMock).toHaveBeenCalledWith(true));
    expect(store.getActions()).toContainEqual(
      expect.objectContaining({
        payload: expect.objectContaining({ description: 'Driver assigned successfully' }),
      })
    );
  });
});
