import { fireEvent, render, screen } from '@testing-library/react';
import { Formik } from 'formik';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import ObjectionApplicationDetailsStep from '../../../components/objection/ObjectionApplicationDetailsStep';
import { ObjectionApplicantDetailsValues } from '../../../types';
import { EMPTY_OBJECTION_VALUES } from '../../../utils/objectionForm';

// antd's first render is slow on a cold, parallel run — the 5s default flakes.
vi.setConfig({ testTimeout: 30000 });

const onApplicationNumberChange = vi.fn();

const renderStep = (
    props: Partial<Parameters<typeof ObjectionApplicationDetailsStep>[0]> = {},
    values: Partial<ObjectionApplicantDetailsValues> = {}
) =>
    render(
        <Formik initialValues={{ ...EMPTY_OBJECTION_VALUES, ...values }} onSubmit={vi.fn()}>
            <ObjectionApplicationDetailsStep
                isLookingUp={false}
                lookupError={null}
                isFetched={false}
                onApplicationNumberChange={onApplicationNumberChange}
                {...props}
            />
        </Formik>
    );

// Labels sit inside antd form items; the select itself carries the disabled class.
const selectFor = (label: string) =>
    screen.getByText(label, { selector: 'label, label *' }).closest('.ant-form-item')!.querySelector('.ant-select') as HTMLElement;

describe('ObjectionApplicationDetailsStep', () => {
    beforeEach(() => {
        vi.clearAllMocks();
    });

    it('renders every field label', () => {
        renderStep();

        [
            'Application Number',
            'Brand',
            'Class',
            'Application Date',
            'Notice Date',
            'Objection Section',
            'Proof Available',
            'Applicant Name',
            'Salutation',
            'Authorized Person',
            'Applicant Address',
        ].forEach((label) => expect(screen.getByText(label, { selector: 'label, label *' })).toBeInTheDocument());
    });

    it('calls onApplicationNumberChange as the user types', () => {
        renderStep();

        fireEvent.change(screen.getByPlaceholderText('Enter the application number'), { target: { value: '1234567' } });

        expect(onApplicationNumberChange).toHaveBeenCalledWith('1234567');
    });

    it('shows the lookup error when present', () => {
        renderStep({ lookupError: 'No application found for this application number.' });

        expect(screen.getByText('No application found for this application number.')).toBeInTheDocument();
    });

    it('shows a loading icon while looking up and a search icon otherwise', () => {
        const { unmount } = renderStep({ isLookingUp: true });
        expect(document.querySelector('.anticon-loading')).toBeInTheDocument();
        expect(document.querySelector('.anticon-search')).not.toBeInTheDocument();
        unmount();

        renderStep();
        expect(document.querySelector('.anticon-search')).toBeInTheDocument();
        expect(document.querySelector('.anticon-loading')).not.toBeInTheDocument();
    });

    it('always disables the fetched fields', () => {
        renderStep({ isFetched: true });

        expect(screen.getAllByPlaceholderText('Fetched from the application number')).toHaveLength(5);
        screen.getAllByPlaceholderText('Fetched from the application number').forEach((input) => expect(input).toBeDisabled());
        expect(screen.getByPlaceholderText('Enter the application number')).toBeEnabled();
    });

    it('locks the user-entered fields until a lookup succeeds', () => {
        renderStep({ isFetched: false });

        expect(screen.getByPlaceholderText('Enter the authorized person')).toBeDisabled();
        expect(screen.getByPlaceholderText('Select the notice date')).toBeDisabled();
        expect(selectFor('Salutation')).toHaveClass('ant-select-disabled');
        expect(selectFor('Objection Section')).toHaveClass('ant-select-disabled');
        expect(selectFor('Proof Available')).toHaveClass('ant-select-disabled');
    });

    it('unlocks the user-entered fields once fetched', () => {
        renderStep({ isFetched: true });

        expect(screen.getByPlaceholderText('Enter the authorized person')).toBeEnabled();
        expect(screen.getByPlaceholderText('Select the notice date')).toBeEnabled();
        expect(selectFor('Salutation')).not.toHaveClass('ant-select-disabled');
        expect(selectFor('Objection Section')).not.toHaveClass('ant-select-disabled');
        expect(selectFor('Proof Available')).not.toHaveClass('ant-select-disabled');
    });

    it('shows the fetched values from Formik', () => {
        renderStep(
            { isFetched: true },
            { applicationNumber: '1234567', brand: 'Peko', trademarkClass: 'Class 9', applicantName: 'Peko Pvt Ltd' }
        );

        expect(screen.getByDisplayValue('1234567')).toBeInTheDocument();
        expect(screen.getByDisplayValue('Peko')).toBeInTheDocument();
        expect(screen.getByDisplayValue('Class 9')).toBeInTheDocument();
        expect(screen.getByDisplayValue('Peko Pvt Ltd')).toBeInTheDocument();
    });
});
