import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { useFormikContext } from 'formik';
import { Provider } from 'react-redux';
import configureStore from 'redux-mock-store';
import { vi, describe, it, beforeEach, expect } from 'vitest';

import DocUpload from '../../components/documents/DocUpload';

// The mocked inputs write straight into the Formik fields DocUpload validates on submit.
vi.mock('@components/atomic/inputs/DatePickerInput', () => ({
  default: function MockDatePickerInput() {
    const { setFieldValue } = useFormikContext<any>();
    return (
      <button
        type="button"
        data-testid="date-picker"
        onClick={() => setFieldValue('expiryDate', '2099-01-01')}
      >
        Pick Date
      </button>
    );
  },
}));

vi.mock('../../components/documents/DocFileUpload', () => ({
  default: function MockDocFileUpload({ setFileName }: any) {
    const { setFieldValue } = useFormikContext<any>();
    return (
      <button
        type="button"
        data-testid="upload"
        onClick={() => {
          setFieldValue('documentBase', 'base64-data');
          setFieldValue('documentFormat', 'pdf');
          setFileName('UploadedFile.pdf');
        }}
      >
        Upload File
      </button>
    );
  },
}));

vi.mock('@components/molecular/modals/ConfirmationModal', () => ({
  default: ({ handleSubmit }: any) => (
    <button type="button" data-testid="confirm-delete" onClick={handleSubmit}>
      Confirm Delete
    </button>
  ),
}));

const showToastMock = vi.fn((payload: any) => ({ type: 'toast/show', payload }));
vi.mock('@src/slices/apiSlice', () => ({
  showToast: (payload: any) => showToastMock(payload),
}));

const mockStore = configureStore([]);

describe('DocUpload Component', () => {
  let store: any;
  const createDocMock = vi.fn();
  const deleteDocMock = vi.fn();
  const updateDocMock = vi.fn();

  beforeEach(() => {
    store = mockStore({});
    vi.clearAllMocks();
  });

  const setup = (existingData: any = null) =>
    render(
      <Provider store={store}>
        <DocUpload
          label="Fitness Cert"
          type="Fitness"
          existingData={existingData}
          vehicleId="123"
          createDoc={createDocMock}
          deteteDoc={deleteDocMock}
          updateDoc={updateDocMock}
        />
      </Provider>
    );

  const fillAndSubmit = () => {
    fireEvent.click(screen.getByTestId('upload'));
    fireEvent.click(screen.getByTestId('date-picker'));
    fireEvent.click(screen.getByText('Submit'));
  };

  it('renders UI fields correctly', () => {
    setup();
    expect(screen.getByText('Fitness Cert')).toBeInTheDocument();
    expect(screen.getByText('No file uploaded')).toBeInTheDocument();
    expect(screen.getByTestId('date-picker')).toBeInTheDocument();
    expect(screen.getByTestId('upload')).toBeInTheDocument();
  });

  it('asks for a document before creating', async () => {
    setup();
    fireEvent.click(screen.getByText('Submit'));

    await waitFor(() =>
      expect(showToastMock).toHaveBeenCalledWith({
        description: 'Please upload the document',
        variant: 'error',
      })
    );
    expect(createDocMock).not.toHaveBeenCalled();
  });

  it('asks for an expiry date before creating', async () => {
    setup();
    fireEvent.click(screen.getByTestId('upload'));
    fireEvent.click(screen.getByText('Submit'));

    await waitFor(() =>
      expect(showToastMock).toHaveBeenCalledWith({
        description: 'Please select the expiry date',
        variant: 'error',
      })
    );
    expect(createDocMock).not.toHaveBeenCalled();
  });

  it('calls createDoc and shows success toast', async () => {
    createDocMock.mockResolvedValue({ status: true, message: 'Uploaded' });

    setup();
    fillAndSubmit();

    await waitFor(() => {
      expect(createDocMock).toHaveBeenCalledWith({
        vehicleId: '123',
        type: 'Fitness',
        expiryDate: '2099-01-01',
        documentBase: 'base64-data',
        documentFormat: 'pdf',
      });
      expect(showToastMock).toHaveBeenCalledWith({
        description: 'Uploaded ',
        variant: 'success',
      });
    });
    expect(screen.getByText('UploadedFile.pdf')).toBeInTheDocument();
  });

  it('calls createDoc and shows error toast', async () => {
    createDocMock.mockResolvedValue({ status: false, message: 'Error uploading' });

    setup();
    fillAndSubmit();

    await waitFor(() => {
      expect(createDocMock).toHaveBeenCalled();
      expect(showToastMock).toHaveBeenCalledWith({
        description: 'Error uploading',
        variant: 'error',
      });
    });
  });

  describe('with an existing document', () => {
    const existingData = {
      id: 'doc-1',
      fileUrl: 'https://files.example/fitness.pdf',
      expiryDate: '2030-01-01',
    };

    it('shows the saved file and does not resubmit unchanged data', async () => {
      setup(existingData);

      expect(screen.getByText('Fitness Cert', { selector: 'a' })).toHaveAttribute(
        'href',
        existingData.fileUrl
      );

      fireEvent.click(screen.getByText('Submit'));

      await waitFor(() =>
        expect(showToastMock).toHaveBeenCalledWith({
          description: 'No changes in the document',
          variant: 'error',
        })
      );
      expect(updateDocMock).not.toHaveBeenCalled();
    });

    it('calls updateDoc when the document changes', async () => {
      updateDocMock.mockResolvedValue({ status: true, message: 'Updated' });

      setup(existingData);
      fillAndSubmit();

      await waitFor(() =>
        expect(updateDocMock).toHaveBeenCalledWith(
          'doc-1',
          expect.objectContaining({ expiryDate: '2099-01-01', documentFormat: 'pdf' })
        )
      );
      expect(createDocMock).not.toHaveBeenCalled();
      await waitFor(() =>
        expect(showToastMock).toHaveBeenCalledWith({ description: 'Updated ', variant: 'success' })
      );
    });

    it('deletes the document after confirmation', async () => {
      deleteDocMock.mockResolvedValue(true);

      setup(existingData);
      fireEvent.click(screen.getByRole('button', { name: /delete/i }));
      fireEvent.click(screen.getByTestId('confirm-delete'));

      await waitFor(() => expect(deleteDocMock).toHaveBeenCalledWith('doc-1'));
      await waitFor(() =>
        expect(showToastMock).toHaveBeenCalledWith({
          description: 'Document deleted successfully',
          variant: 'success',
        })
      );
    });
  });
});
