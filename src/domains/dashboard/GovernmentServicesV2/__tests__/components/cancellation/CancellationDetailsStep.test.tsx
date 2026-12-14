import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { Formik, useFormikContext } from 'formik';
import { beforeEach, describe, expect, it, Mock, vi } from 'vitest';

import { checkGstStatusApi } from '../../../apis';
import CancellationDetailsStep from '../../../components/cancellation/CancellationDetailsStep';
import { GstCancellationValues } from '../../../types';
import { EMPTY_CANCELLATION_VALUES } from '../../../utils/gstCancellationForm';

vi.setConfig({ testTimeout: 30000 });

const ROLE = 'corporate';

vi.mock('../../../apis', () => ({
    checkGstStatusApi: vi.fn(),
}));

// The shared picker has its own test — stubbed here to read back the props this step passes it.
vi.mock('../../../components/vendorDirector/VendorDirectorSelect', () => ({
    default: function MockVendorDirectorSelect(props: {
        name: string;
        label: string;
        placeholder: string;
        isDisabled: boolean;
        options: { label: string; value: string }[];
        onSelectDirector: (id: string) => void;
        onAddDirector: () => void;
    }) {
        return (
            <div data-testid="director-select">
                <span>name:{props.name}</span>
                <span>label:{props.label}</span>
                <span>placeholder:{props.placeholder}</span>
                <span>disabled:{String(props.isDisabled)}</span>
                <span>options:{props.options.map((o) => o.label).join(',')}</span>
                <button type="button" onClick={() => props.onSelectDirector('P1')}>
                    select director
                </button>
                <button type="button" onClick={props.onAddDirector}>
                    add director
                </button>
            </div>
        );
    },
}));

const VALID_GSTIN = '29ABCDE1234F1Z5';
const DIRECTOR_OPTIONS = [{ label: 'John Doe', value: 'P1' }];

const onSelectDirector = vi.fn();
const onAddDirector = vi.fn();
const onVerifiedChange = vi.fn();

function ValuesSpy() {
    const { values } = useFormikContext<GstCancellationValues>();
    return <output data-testid="values">{JSON.stringify(values)}</output>;
}

const formValues = () => JSON.parse(screen.getByTestId('values').textContent!) as GstCancellationValues;

const renderStep = (
    props: Partial<Parameters<typeof CancellationDetailsStep>[0]> = {},
    values: Partial<GstCancellationValues> = {}
) =>
    render(
        <Formik initialValues={{ ...EMPTY_CANCELLATION_VALUES, ...values }} onSubmit={vi.fn()}>
            <>
                <CancellationDetailsStep
                    directorOptions={DIRECTOR_OPTIONS}
                    isLoadingDirectors={false}
                    onSelectDirector={onSelectDirector}
                    onAddDirector={onAddDirector}
                    userId={42}
                    role={ROLE}
                    onVerifiedChange={onVerifiedChange}
                    {...props}
                />
                <ValuesSpy />
            </>
        </Formik>
    );

const gstinInput = () => screen.getByPlaceholderText('e.g., 29ABCDE1234F1Z5');

describe('CancellationDetailsStep', () => {
    beforeEach(() => {
        vi.clearAllMocks();
        (checkGstStatusApi as Mock).mockResolvedValue({ verified: true });
    });

    it('renders the salutation, GSTIN and reason fields plus the director picker', () => {
        renderStep();

        ['Salutation', 'GSTIN', 'Reason for Cancellation'].forEach((label) =>
            expect(screen.getByText(label, { selector: 'label, label *' })).toBeInTheDocument()
        );
        expect(screen.getByText('name:selectedDirectorId')).toBeInTheDocument();
        expect(screen.getByText('label:Authorized Person')).toBeInTheDocument();
        expect(screen.getByText('options:John Doe')).toBeInTheDocument();
        expect(screen.getByPlaceholderText('Describe the reason for cancelling this GST registration')).toBeInTheDocument();
    });

    it('enables the director picker with its normal placeholder once loaded', () => {
        renderStep();

        expect(screen.getByText('placeholder:Select the authorized person')).toBeInTheDocument();
        expect(screen.getByText('disabled:false')).toBeInTheDocument();
    });

    it('disables the director picker while directors load', () => {
        renderStep({ isLoadingDirectors: true });

        expect(screen.getByText('placeholder:Loading…')).toBeInTheDocument();
        expect(screen.getByText('disabled:true')).toBeInTheDocument();
    });

    it('forwards director selection and add callbacks', () => {
        renderStep();

        fireEvent.click(screen.getByRole('button', { name: 'select director' }));
        fireEvent.click(screen.getByRole('button', { name: 'add director' }));

        expect(onSelectDirector).toHaveBeenCalledWith('P1');
        expect(onAddDirector).toHaveBeenCalledTimes(1);
    });

    it('sets the salutation from the dropdown', async () => {
        renderStep();

        fireEvent.mouseDown(document.getElementById('salutation')!);
        fireEvent.click(await screen.findByText('Mrs.', { selector: '.ant-select-item-option-content' }));

        await waitFor(() => expect(formValues().salutation).toBe('Mrs.'));
    });

    it('stores the reason as typed', async () => {
        renderStep();

        fireEvent.change(screen.getByPlaceholderText('Describe the reason for cancelling this GST registration'), {
            target: { value: 'Business closed' },
        });

        await waitFor(() => expect(formValues().reasonForCancellation).toBe('Business closed'));
    });

    describe('GSTIN status check', () => {
        it('reports unverified and skips the check for an incomplete GSTIN', async () => {
            renderStep();

            fireEvent.change(gstinInput(), { target: { value: '29ABCDE' } });

            await waitFor(() => expect(formValues().gstin).toBe('29ABCDE'));
            expect(onVerifiedChange).toHaveBeenLastCalledWith(false);
            expect(checkGstStatusApi).not.toHaveBeenCalled();
        });

        it('uppercases input, verifies a well-formed GSTIN and shows a check mark', async () => {
            renderStep();

            fireEvent.change(gstinInput(), { target: { value: VALID_GSTIN.toLowerCase() } });

            await waitFor(() => expect(checkGstStatusApi).toHaveBeenCalledWith(42, 'corporate', VALID_GSTIN));
            expect(formValues().gstin).toBe(VALID_GSTIN);
            await waitFor(() => expect(onVerifiedChange).toHaveBeenLastCalledWith(true));
            expect(document.querySelector('.anticon-check-circle')).toBeInTheDocument();
            expect(document.querySelector('.anticon-loading')).not.toBeInTheDocument();
        });

        it('shows a spinner while the check is in flight', async () => {
            (checkGstStatusApi as Mock).mockReturnValue(new Promise(() => {}));
            renderStep();

            fireEvent.change(gstinInput(), { target: { value: VALID_GSTIN } });

            await waitFor(() => expect(document.querySelector('.anticon-loading')).toBeInTheDocument());
            expect(document.querySelector('.anticon-check-circle')).not.toBeInTheDocument();
        });

        it('reports unverified when the check fails', async () => {
            (checkGstStatusApi as Mock).mockResolvedValue({ error: 'GSTIN is not Active' });
            renderStep();

            fireEvent.change(gstinInput(), { target: { value: VALID_GSTIN } });

            await waitFor(() => expect(checkGstStatusApi).toHaveBeenCalled());
            await waitFor(() => expect(document.querySelector('.anticon-loading')).not.toBeInTheDocument());
            expect(onVerifiedChange).toHaveBeenLastCalledWith(false);
            expect(onVerifiedChange).not.toHaveBeenCalledWith(true);
            expect(document.querySelector('.anticon-check-circle')).not.toBeInTheDocument();
        });

        it('verifies a GSTIN resumed from a draft on mount', async () => {
            renderStep({}, { gstin: VALID_GSTIN });

            await waitFor(() => expect(onVerifiedChange).toHaveBeenLastCalledWith(true));
            expect(checkGstStatusApi).toHaveBeenCalledTimes(1);
        });

        it('drops verification when the GSTIN is edited to an invalid value', async () => {
            renderStep();

            fireEvent.change(gstinInput(), { target: { value: VALID_GSTIN } });
            await waitFor(() => expect(document.querySelector('.anticon-check-circle')).toBeInTheDocument());

            fireEvent.change(gstinInput(), { target: { value: VALID_GSTIN.slice(0, 10) } });

            await waitFor(() => expect(onVerifiedChange).toHaveBeenLastCalledWith(false));
            expect(document.querySelector('.anticon-check-circle')).not.toBeInTheDocument();
        });

        it('re-checks a different valid GSTIN', async () => {
            renderStep();

            fireEvent.change(gstinInput(), { target: { value: VALID_GSTIN } });
            await waitFor(() => expect(checkGstStatusApi).toHaveBeenCalledTimes(1));

            fireEvent.change(gstinInput(), { target: { value: '27ABCDE1234F1Z5' } });

            await waitFor(() => expect(checkGstStatusApi).toHaveBeenCalledTimes(2));
            expect(checkGstStatusApi).toHaveBeenLastCalledWith(42, 'corporate', '27ABCDE1234F1Z5');
        });

        it('ignores a stale result after the GSTIN changes', async () => {
            let resolveFirst: (value: unknown) => void = () => {};
            (checkGstStatusApi as Mock)
                .mockReturnValueOnce(
                    new Promise((r) => {
                        resolveFirst = r;
                    })
                )
                .mockResolvedValueOnce({ error: 'not active' });
            renderStep();

            fireEvent.change(gstinInput(), { target: { value: VALID_GSTIN } });
            await waitFor(() => expect(checkGstStatusApi).toHaveBeenCalledTimes(1));
            fireEvent.change(gstinInput(), { target: { value: '27ABCDE1234F1Z5' } });
            await waitFor(() => expect(checkGstStatusApi).toHaveBeenCalledTimes(2));

            resolveFirst({ verified: true });
            await new Promise((resolve) => {
                setTimeout(resolve, 20);
            });

            expect(onVerifiedChange).not.toHaveBeenCalledWith(true);
            expect(document.querySelector('.anticon-check-circle')).not.toBeInTheDocument();
        });
    });
});
