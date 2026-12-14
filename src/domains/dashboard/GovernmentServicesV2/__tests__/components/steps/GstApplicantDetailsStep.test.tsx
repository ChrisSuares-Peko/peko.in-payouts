import { fireEvent, render, screen } from '@testing-library/react';
import { Formik } from 'formik';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import GstApplicantDetailsStep from '../../../components/steps/GstApplicantDetailsStep';
import { GstApplicationValues, GstAuthorizedPerson } from '../../../types';
import { EMPTY_GST_VALUES } from '../../../utils/gstForm';

// antd Select/DatePicker interactions are slow when the suite runs under parallel load.
vi.setConfig({ testTimeout: 30000 });

const USER_ROLE = 'corporate';

type PersonFields = Omit<GstAuthorizedPerson, 'key'>;

const mockModal = vi.fn();

const NEW_PERSON: PersonFields = {
    salutation: 'Ms.',
    fullName: 'Asha Rao',
    pan: 'ASHAR1234F',
    dob: '02-02-1992',
    mobile: '9000000000',
    email: 'asha@x.com',
    relationship: 'Partner',
};

// Stub keeps the step's own add/edit bookkeeping under test without driving the real modal form.
vi.mock('../../../components/steps/AuthorizedPersonModal', () => ({
    default: function MockAuthorizedPersonModal(props: {
        open: boolean;
        initialValues: PersonFields | null;
        userId?: number;
        role?: string;
        onClose: () => void;
        onSubmit: (values: PersonFields) => void;
    }) {
        mockModal(props);
        if (!props.open) return null;
        return (
            <div data-testid="person-modal">
                <span>{props.initialValues ? `editing:${props.initialValues.fullName}` : 'adding'}</span>
                <button type="button" onClick={() => props.onSubmit({ ...NEW_PERSON })}>
                    Submit person
                </button>
                <button type="button" onClick={props.onClose}>
                    Close person
                </button>
            </div>
        );
    },
}));

const person = (key: string, fullName: string, overrides: Partial<PersonFields> = {}): GstAuthorizedPerson => ({
    key,
    salutation: 'Mr.',
    fullName,
    pan: 'ABCDE1234F',
    dob: '01-01-1990',
    mobile: '9876543210',
    email: `${key}@x.com`,
    relationship: 'Director',
    ...overrides,
});

const renderStep = (values: Partial<GstApplicationValues> = {}) =>
    render(
        <Formik initialValues={{ ...EMPTY_GST_VALUES, ...values }} onSubmit={vi.fn()}>
            {(formik) => (
                <>
                    <output data-testid="primary-key">{formik.values.primaryAuthorizedPersonKey}</output>
                    <output data-testid="persons">
                        {formik.values.authorizedPersons.map((p) => `${p.key}:${p.fullName}`).join('|')}
                    </output>
                    <output data-testid="pan-value">{formik.values.pan}</output>
                    <GstApplicantDetailsStep values={formik.values} userId={1} role={USER_ROLE} />
                </>
            )}
        </Formik>
    );

const label = (text: string) => screen.queryByText(text, { selector: 'label, label *' });

describe('GstApplicantDetailsStep', () => {
    beforeEach(() => {
        vi.clearAllMocks();
        vi.stubGlobal('crypto', { randomUUID: vi.fn(() => 'new-key') });
    });

    afterEach(() => {
        vi.unstubAllGlobals();
    });

    it('renders the applicant fields with a disabled business name', () => {
        renderStep({ businessName: 'Peko Pvt Ltd' });

        [
            'Applicant Type',
            'Nature of possession of premises',
            'Business Name',
            'Salutation',
            'PAN Number',
            'Mobile Number',
            'Email',
            'Authorized Person (used for this GST filing)',
        ].forEach((text) => expect(label(text)).toBeInTheDocument());
        expect(screen.getByDisplayValue('Peko Pvt Ltd')).toBeDisabled();
        expect(screen.getByText('Authorized Persons')).toBeInTheDocument();
    });

    it.each(['', 'Proprietorship', 'Partnership'])('hides CIN/DOI for entity type %j', (entityType) => {
        renderStep({ entityType });

        expect(label('CIN/LLPIN')).not.toBeInTheDocument();
        expect(label('Date of Incorporation')).not.toBeInTheDocument();
    });

    it('shows CIN/DOI for companies', () => {
        renderStep({ entityType: 'Private Limited' });

        expect(label('CIN/LLPIN')).toBeInTheDocument();
        expect(label('Date of Incorporation')).toBeInTheDocument();
    });

    it('uppercases the PAN as it is typed', () => {
        renderStep();

        fireEvent.change(screen.getByPlaceholderText('e.g., ABCDE1234F'), { target: { value: 'abcde1234f' } });

        expect(screen.getByTestId('pan-value')).toHaveTextContent('ABCDE1234F');
    });

    it('picks an applicant type from the dropdown', async () => {
        renderStep();

        fireEvent.mouseDown(document.getElementById('applicantType')!);
        fireEvent.click(await screen.findByText('GST Practitioner', { selector: '.ant-select-item-option-content' }));

        expect(await screen.findByText('GST Practitioner', { selector: '.ant-select-selection-item' })).toBeInTheDocument();
    });

    it('passes userId/role to a closed modal and shows no preview with no persons', () => {
        renderStep();

        expect(mockModal).toHaveBeenCalledWith(
            expect.objectContaining({ open: false, userId: 1, role: 'corporate', initialValues: null })
        );
        expect(screen.queryByText(/Person \d of/)).not.toBeInTheDocument();
    });

    it('adds a person through the modal and selects them as primary', () => {
        renderStep();

        fireEvent.click(screen.getByRole('button', { name: '+ Add Person' }));
        expect(screen.getByTestId('person-modal')).toHaveTextContent('adding');

        fireEvent.click(screen.getByRole('button', { name: 'Submit person' }));

        expect(screen.getByTestId('persons')).toHaveTextContent('new-key:Asha Rao');
        expect(screen.getByTestId('primary-key')).toHaveTextContent('new-key');
        expect(screen.getByText('Person 1 of 1')).toBeInTheDocument();
        expect(screen.getByText('ASHAR1234F')).toBeInTheDocument();
        // A single person can't be removed.
        expect(screen.queryByRole('button', { name: 'Remove this person' })).not.toBeInTheDocument();
    });

    it('closes the modal', () => {
        renderStep();

        fireEvent.click(screen.getByRole('button', { name: '+ Add Person' }));
        fireEvent.click(screen.getByRole('button', { name: 'Close person' }));

        expect(screen.queryByTestId('person-modal')).not.toBeInTheDocument();
    });

    it('previews the selected person with dashes for empty fields', () => {
        renderStep({
            authorizedPersons: [person('p1', 'John Doe', { dob: '' })],
            primaryAuthorizedPersonKey: 'p1',
        });

        expect(screen.getByText('Person 1 of 1')).toBeInTheDocument();
        expect(screen.getByText('John Doe', { selector: 'strong, strong *' })).toBeInTheDocument();
        expect(screen.getByText('--')).toBeInTheDocument();
    });

    it('edits the selected person in place, keeping their key', () => {
        renderStep({
            authorizedPersons: [person('p1', 'John Doe'), person('p2', 'Jane Roe')],
            primaryAuthorizedPersonKey: 'p2',
        });

        expect(screen.getByText('Person 2 of 2')).toBeInTheDocument();
        fireEvent.click(screen.getByRole('button', { name: 'Edit' }));
        expect(screen.getByTestId('person-modal')).toHaveTextContent('editing:Jane Roe');

        fireEvent.click(screen.getByRole('button', { name: 'Submit person' }));

        expect(screen.getByTestId('persons')).toHaveTextContent('p1:John Doe|p2:Asha Rao');
        expect(screen.getByTestId('primary-key')).toHaveTextContent('p2');
    });

    it('removes the selected person and falls back to the first remaining one', () => {
        renderStep({
            authorizedPersons: [person('p1', 'John Doe'), person('p2', 'Jane Roe')],
            primaryAuthorizedPersonKey: 'p2',
        });

        fireEvent.click(screen.getByRole('button', { name: 'Remove this person' }));

        expect(screen.getByTestId('persons')).toHaveTextContent('p1:John Doe');
        expect(screen.getByTestId('persons')).not.toHaveTextContent('p2');
        expect(screen.getByTestId('primary-key')).toHaveTextContent('p1');
        expect(screen.getByText('Person 1 of 1')).toBeInTheDocument();
    });

    it('switches the primary person from the dropdown, labelling unnamed persons by position', async () => {
        renderStep({
            authorizedPersons: [person('p1', 'John Doe'), person('p2', '')],
            primaryAuthorizedPersonKey: 'p1',
        });

        fireEvent.mouseDown(document.getElementById('primaryAuthorizedPersonKey')!);
        fireEvent.click(await screen.findByText('Person 2', { selector: '.ant-select-item-option-content' }));

        expect(screen.getByTestId('primary-key')).toHaveTextContent('p2');
        expect(screen.getByText('Person 2 of 2')).toBeInTheDocument();
    });

    it('shows no preview when the primary key does not match any person', () => {
        renderStep({ authorizedPersons: [person('p1', 'John Doe')], primaryAuthorizedPersonKey: 'gone' });

        expect(screen.queryByText(/Person \d of/)).not.toBeInTheDocument();
        expect(screen.queryByRole('button', { name: 'Edit' })).not.toBeInTheDocument();
    });
});
