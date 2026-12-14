/* eslint-disable react/button-has-type */
import React from 'react';

import { configureStore } from '@reduxjs/toolkit';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { Provider } from 'react-redux';
import { vi, describe, it, expect, beforeEach } from 'vitest';

import DocModal from '../../components/documents/DocModal';

vi.mock('@components/atomic/inputs/SelectInput', () => ({
  default: ({ options }: any) => (
    <div data-testid="select-input">
      {options.map((o: any) => (
        <span key={o.value}>{o.label}</span>
      ))}
    </div>
  ),
}));
vi.mock('@components/atomic/inputs/DatePickerInput', () => ({
  default: () => <div data-testid="date-picker-input" />,
}));
vi.mock('@components/atomic/inputs/FileUploadInput', () => ({
  default: () => <div data-testid="file-upload-input" />,
}));


vi.mock('@src/slices/apiSlice', () => ({
  showToast: (payload: any) => ({ type: 'toast/show', payload }),
}));

vi.mock('@components/molecular/modals/CustomModalWithForm', () => ({
  default: ({ children, modalTitle, handleFormSubmit }: any) => (
    <div>
      <h1>{modalTitle}</h1>
      {children}
      <button onClick={() => handleFormSubmit({ type: 'Fitness', expiryDate: '2025-01-01' })}>
        Submit
      </button>
    </div>
  ),
}));

describe('DocModal Component', () => {
  let store: any;
  const createDocMock = vi.fn();

  beforeEach(() => {
   
    store = configureStore({
      reducer: {},
      middleware: (getDefaultMiddleware) =>
        getDefaultMiddleware({ serializableCheck: false }),
    });
    vi.clearAllMocks();
  });

  const handleCancelMock = vi.fn();

  const setup = (props = {}) =>
    render(
      <Provider store={store}>
        <DocModal
          open
          handleCancel={handleCancelMock}
          vehicleId="123"
          createDoc={createDocMock}
          existingDocs={[]}
          {...props}
        />
      </Provider>
    );

  it('hides document types that already exist for the vehicle', () => {
    setup({ existingDocs: [{ type: 'Fitness' }] });

    expect(screen.queryByText('Fitness')).not.toBeInTheDocument();
    expect(screen.getByText('Road Tax')).toBeInTheDocument();
    expect(screen.getByText('Other Vehicle Related Docs')).toBeInTheDocument();
  });

  it('renders modal with form fields', () => {
    setup();

    expect(screen.getByText('Document Management')).toBeInTheDocument();
    expect(screen.getByTestId('select-input')).toBeInTheDocument();
    expect(screen.getByTestId('date-picker-input')).toBeInTheDocument();
    expect(screen.getByTestId('file-upload-input')).toBeInTheDocument();
  });

  it('calls createDoc and dispatches success toast on successful submit', async () => {
    createDocMock.mockResolvedValue({ status: true, message: 'Document Created' });

    const dispatchSpy = vi.spyOn(store, 'dispatch');

    setup();

    fireEvent.click(screen.getByText('Submit'));

    await waitFor(() => {
      expect(createDocMock).toHaveBeenCalled();
      expect(dispatchSpy).toHaveBeenCalledWith({
        type: 'toast/show',
        payload: { description: 'Document Created ', variant: 'success' },
      });
    });
    // The modal closes itself after a successful upload.
    expect(handleCancelMock).toHaveBeenCalled();
  });

  it('calls createDoc and dispatches error toast on failed submit', async () => {
    createDocMock.mockResolvedValue({ status: false, message: 'Failed to upload' });

    const dispatchSpy = vi.spyOn(store, 'dispatch');

    setup();

    fireEvent.click(screen.getByText('Submit'));

    await waitFor(() => {
      expect(createDocMock).toHaveBeenCalled();
      expect(dispatchSpy).toHaveBeenCalledWith({
        type: 'toast/show',
        payload: { description: 'Failed to upload', variant: 'error' },
      });
    });
    // A failure keeps the modal open so the user can retry.
    expect(handleCancelMock).not.toHaveBeenCalled();
  });
});
