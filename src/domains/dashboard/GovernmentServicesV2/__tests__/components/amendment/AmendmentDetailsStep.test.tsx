import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { Formik, useFormikContext } from 'formik';
import { beforeEach, describe, expect, it, Mock, vi } from 'vitest';

import { checkGstStatusApi } from '../../../apis';
import AmendmentDetailsStep from '../../../components/amendment/AmendmentDetailsStep';
import { GstAmendmentValues } from '../../../types';
import { EMPTY_AMENDMENT_VALUES } from '../../../utils/gstAmendmentForm';

vi.mock('../../../apis', () => ({
    checkGstStatusApi: vi.fn(),
}));

// Shared vendor-director picker is covered by its own tests — stubbed to expose its props.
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
                <span>
                    {props.name}|{props.label}|{props.placeholder}|disabled:{String(props.isDisabled)}|options:
                    {props.options.map((o) => o.label).join(',')}
                </span>
                <button type="button" onClick={() => props.onSelectDirector('P-1')}>
                    pick director
                </button>
                <button type="button" onClick={() => props.onAddDirector()}>
                    add director
                </button>
            </div>
        );
    },
}));

vi.setConfig({ testTimeout: 30000 });

const VALID_GSTIN = '29ABCDE1234F1Z5';
// A user role, not an ARIA role — kept in a variable so jsx-a11y/aria-role doesn't flag the prop.
const USER_ROLE = 'corporate';

const onSelectDirector = vi.fn();
const onAddDirector = vi.fn();
const onHsnSearch = vi.fn();
const onGstinVerifiedChange = vi.fn();

const ValuesProbe = () => {
    const { values } = useFormikContext<GstAmendmentValues>();
    return <output data-testid="values">{JSON.stringify(values)}</output>;
};

const formValues = () => JSON.parse(screen.getByTestId('values').textContent!) as GstAmendmentValues;

const renderStep = (
    props: Partial<Parameters<typeof AmendmentDetailsStep>[0]> = {},
    values: Partial<GstAmendmentValues> = {}
) =>
    render(
        <Formik initialValues={{ ...EMPTY_AMENDMENT_VALUES, ...values }} onSubmit={vi.fn()}>
            <>
                <AmendmentDetailsStep
                    directorOptions={[{ label: 'John Doe', value: 'P-1' }]}
                    isLoadingDirectors={false}
                    onSelectDirector={onSelectDirector}
                    onAddDirector={onAddDirector}
                    hsnSearchResults={[]}
                    isSearchingHsn={false}
                    onHsnSearch={onHsnSearch}
                    isRevocation={false}
                    userId={42}
                    role={USER_ROLE}
                    onGstinVerifiedChange={onGstinVerifiedChange}
                    {...props}
                />
                <ValuesProbe />
            </>
        </Formik>
    );

const label = (text: string) => screen.queryByText(text, { selector: 'label, label *' });

// The HSN select has no id/label — reach it through its "n/5 selected" counter.
const hsnSelect = () => screen.getByText(/\/5 selected$/).parentElement!.querySelector('.ant-select') as HTMLElement;

describe('AmendmentDetailsStep', () => {
    beforeEach(() => {
        vi.clearAllMocks();
        (checkGstStatusApi as Mock).mockResolvedValue({ verified: true });
    });

    it('renders the always-visible fields', () => {
        renderStep();

        ['Salutation', 'GSTIN Number', 'GST User Id', 'GST Password', 'Amendment Type', 'Reason for Amendment'].forEach((text) =>
            expect(label(text)).toBeInTheDocument()
        );
        expect(screen.getByPlaceholderText('Enter the GSTIN')).toHaveAttribute('maxlength', '15');
        expect(document.querySelector('input[name="gstPassword"]')).toHaveAttribute('type', 'password');
    });

    it('hides the conditional fields by default', () => {
        renderStep();

        expect(label('Nature of Business Activity')).not.toBeInTheDocument();
        expect(screen.queryByText(/Top 5 - Goods/)).not.toBeInTheDocument();
        expect(label('Additional Place of Address')).not.toBeInTheDocument();
    });

    it('shows business activity and HSN fields for Business Activity Change', () => {
        renderStep({}, { amendmentTypes: ['Business Activity Change'] });

        expect(label('Nature of Business Activity')).toBeInTheDocument();
        expect(screen.getByText(/Top 5 - Goods & Services/)).toBeInTheDocument();
        expect(screen.getByText('0/5 selected')).toBeInTheDocument();
        expect(label('Additional Place of Address')).not.toBeInTheDocument();
    });

    it('shows the additional place of address for APOB Address Change', () => {
        renderStep({}, { amendmentTypes: ['APOB Address Change'] });

        expect(label('Additional Place of Address')).toBeInTheDocument();
        expect(label('Nature of Business Activity')).not.toBeInTheDocument();
    });

    it('always shows the additional place of address for a revocation', () => {
        renderStep({ isRevocation: true });

        expect(label('Additional Place of Address')).toBeInTheDocument();
    });

    it('selects a salutation', async () => {
        renderStep();

        fireEvent.mouseDown(document.getElementById('salutation')!);
        fireEvent.click(await screen.findByText('Dr.', { selector: '.ant-select-item-option-content' }));

        await waitFor(() => expect(formValues().salutation).toBe('Dr.'));
    });

    describe('authorized person', () => {
        it('passes the director options and handlers to the vendor-director picker', () => {
            renderStep();

            expect(screen.getByTestId('director-select')).toHaveTextContent(
                'selectedDirectorId|Authorized Person|Select the authorized person|disabled:false|options:John Doe'
            );
            fireEvent.click(screen.getByRole('button', { name: 'pick director' }));
            fireEvent.click(screen.getByRole('button', { name: 'add director' }));

            expect(onSelectDirector).toHaveBeenCalledWith('P-1');
            expect(onAddDirector).toHaveBeenCalled();
        });

        it('disables the picker with a loading placeholder while directors load', () => {
            renderStep({ isLoadingDirectors: true });

            expect(screen.getByTestId('director-select')).toHaveTextContent('|Loading…|disabled:true');
        });
    });

    describe('GSTIN verification', () => {
        it('reports unverified and skips the API for an invalid GSTIN', async () => {
            renderStep({}, { gstin: '29ABCDE' });

            await waitFor(() => expect(onGstinVerifiedChange).toHaveBeenCalledWith(false));
            expect(checkGstStatusApi).not.toHaveBeenCalled();
            expect(document.querySelector('.anticon-check-circle')).not.toBeInTheDocument();
        });

        it('verifies a valid GSTIN and shows the check icon', async () => {
            renderStep({}, { gstin: VALID_GSTIN });

            await waitFor(() => expect(onGstinVerifiedChange).toHaveBeenCalledWith(true));
            expect(checkGstStatusApi).toHaveBeenCalledWith(42, 'corporate', VALID_GSTIN);
            expect(document.querySelector('.anticon-check-circle')).toBeInTheDocument();
        });

        it('shows a loading icon while the check is in flight', async () => {
            (checkGstStatusApi as Mock).mockReturnValue(new Promise(() => {}));
            renderStep({}, { gstin: VALID_GSTIN });

            await waitFor(() => expect(document.querySelector('.anticon-loading')).toBeInTheDocument());
            expect(document.querySelector('.anticon-check-circle')).not.toBeInTheDocument();
        });

        // NOTE: the API's error message is discarded — the user sees no reason, only the missing tick.
        it('reports unverified when the status check fails', async () => {
            (checkGstStatusApi as Mock).mockResolvedValue({ error: 'GSTIN is cancelled' });
            renderStep({}, { gstin: VALID_GSTIN });

            await waitFor(() => expect(checkGstStatusApi).toHaveBeenCalled());
            await waitFor(() => expect(document.querySelector('.anticon-loading')).not.toBeInTheDocument());
            expect(onGstinVerifiedChange).not.toHaveBeenCalledWith(true);
            expect(onGstinVerifiedChange).toHaveBeenLastCalledWith(false);
            expect(screen.queryByText('GSTIN is cancelled')).not.toBeInTheDocument();
            expect(document.querySelector('.anticon-check-circle')).not.toBeInTheDocument();
        });

        it('uppercases a typed GSTIN and verifies it', async () => {
            renderStep();

            fireEvent.change(screen.getByPlaceholderText('Enter the GSTIN'), { target: { value: VALID_GSTIN.toLowerCase() } });

            await waitFor(() => expect(checkGstStatusApi).toHaveBeenCalledWith(42, 'corporate', VALID_GSTIN));
            expect(formValues().gstin).toBe(VALID_GSTIN);
        });

        it('drops the verification when the GSTIN is edited to an invalid value', async () => {
            renderStep({}, { gstin: VALID_GSTIN });
            await waitFor(() => expect(onGstinVerifiedChange).toHaveBeenCalledWith(true));

            fireEvent.change(screen.getByPlaceholderText('Enter the GSTIN'), { target: { value: '29ABC' } });

            await waitFor(() => expect(onGstinVerifiedChange).toHaveBeenLastCalledWith(false));
            expect(document.querySelector('.anticon-check-circle')).not.toBeInTheDocument();
            expect(checkGstStatusApi).toHaveBeenCalledTimes(1);
        });
    });

    describe('HSN multi-select', () => {
        const results = [
            { code: '1001', description: 'Wheat', display: 'HSN - 1001 - Wheat' },
            { code: '1006', description: 'Rice', display: 'HSN - 1006 - Rice' },
        ];

        it('shows already-selected items with their saved description', () => {
            renderStep(
                {},
                { amendmentTypes: ['Business Activity Change'], hsnItems: [{ code: '0901', description: 'Coffee' }] }
            );

            expect(screen.getByText('1/5 selected')).toBeInTheDocument();
            expect(within(hsnSelect()).getByText('HSN - 0901 - Coffee')).toBeInTheDocument();
        });

        it('forwards the search term', () => {
            renderStep({}, { amendmentTypes: ['Business Activity Change'] });

            fireEvent.change(within(hsnSelect()).getByRole('combobox'), { target: { value: 'wheat' } });

            expect(onHsnSearch).toHaveBeenCalledWith('wheat');
        });

        it('shows the searching placeholder while searching', async () => {
            renderStep({ isSearchingHsn: true }, { amendmentTypes: ['Business Activity Change'] });

            fireEvent.mouseDown(hsnSelect().querySelector('.ant-select-selector')!);

            expect(await screen.findByText('Searching…')).toBeInTheDocument();
        });

        it('stores the selected search result as code + description', async () => {
            renderStep({ hsnSearchResults: results }, { amendmentTypes: ['Business Activity Change'] });

            fireEvent.mouseDown(hsnSelect().querySelector('.ant-select-selector')!);
            fireEvent.click(await screen.findByText('HSN - 1006 - Rice', { selector: '.ant-select-item-option-content' }));

            await waitFor(() => expect(formValues().hsnItems).toEqual([{ code: '1006', description: 'Rice' }]));
            expect(screen.getByText('1/5 selected')).toBeInTheDocument();
        });

        it('caps the selection at five codes', async () => {
            const selected = ['01', '02', '03', '04', '05'].map((code) => ({ code, description: `Item ${code}` }));
            renderStep({ hsnSearchResults: results }, { amendmentTypes: ['Business Activity Change'], hsnItems: selected });

            fireEvent.mouseDown(hsnSelect().querySelector('.ant-select-selector')!);
            fireEvent.click(await screen.findByText('HSN - 1001 - Wheat', { selector: '.ant-select-item-option-content' }));

            await waitFor(() => expect(screen.getByText('5/5 selected')).toBeInTheDocument());
            expect(formValues().hsnItems).toEqual(selected);
        });
    });
});
