import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { Formik } from 'formik';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import ExpeditedApplicationDetailsStep from '../../../components/expeditedTrademark/ExpeditedApplicationDetailsStep';
import { ExpeditedApplicantDetailsValues } from '../../../types';
import { EMPTY_EXPEDITED_VALUES } from '../../../utils/expeditedTrademarkForm';

// antd's first render is slow on a cold, parallel run — the 5s default flakes.
vi.setConfig({ testTimeout: 30000 });

const businessOptions = [
    { label: 'Peko Pvt Ltd', value: '555' },
    { label: 'Jane Doe', value: 'APP-2' },
];

const onApplicationNumberChange = vi.fn();
const onSelectBusiness = vi.fn();

const renderStep = (
    props: Partial<Parameters<typeof ExpeditedApplicationDetailsStep>[0]> = {},
    values: Partial<ExpeditedApplicantDetailsValues> = {}
) =>
    render(
        <Formik initialValues={{ ...EMPTY_EXPEDITED_VALUES, ...values }} onSubmit={vi.fn()}>
            <ExpeditedApplicationDetailsStep
                isLookingUp={false}
                lookupError={null}
                businessOptions={businessOptions}
                isLoadingBusinesses={false}
                isAuthorizedPersonLocked={false}
                hasSelectedApplicant={false}
                onApplicationNumberChange={onApplicationNumberChange}
                onSelectBusiness={onSelectBusiness}
                {...props}
            />
        </Formik>
    );

const selectRoot = (id: string) => document.getElementById(id)!.closest('.ant-select') as HTMLElement;

describe('ExpeditedApplicationDetailsStep', () => {
    beforeEach(() => {
        vi.clearAllMocks();
    });

    it('renders every field label', () => {
        renderStep();

        [
            'Application Number',
            'Application Date',
            'Class',
            'Brand',
            'Applicant Name',
            'Entity Type',
            'Salutation',
            'Authorized Person',
            'Applicant Address',
            'Declaration of Reason for Expedited Examination',
        ].forEach((label) => expect(screen.getByText(label, { selector: 'label, label *' })).toBeInTheDocument());
    });

    it('calls onApplicationNumberChange as the user types', () => {
        renderStep();

        fireEvent.change(screen.getByPlaceholderText('Enter the application number'), { target: { value: '1234567' } });

        expect(onApplicationNumberChange).toHaveBeenCalledWith('1234567');
    });

    it('shows the lookup error when present', () => {
        renderStep({ lookupError: 'Application details not found' });

        expect(screen.getByText('Application details not found')).toBeInTheDocument();
    });

    it('shows a loading icon while looking up', () => {
        renderStep({ isLookingUp: true });

        expect(document.querySelector('.anticon-loading')).toBeInTheDocument();
        expect(document.querySelector('.anticon-search')).not.toBeInTheDocument();
    });

    it('disables the fetched and derived fields', () => {
        renderStep();

        screen.getAllByPlaceholderText('Fetched from the application number').forEach((input) => expect(input).toBeDisabled());
        expect(screen.getByPlaceholderText('Filled from the selected business')).toBeDisabled();
        expect(screen.getByPlaceholderText('Select the application date')).toBeEnabled();
        expect(screen.getByPlaceholderText('Enter the applicant address')).toBeEnabled();
        expect(screen.getByPlaceholderText('Enter the reason for requesting expedited examination')).toBeEnabled();
    });

    it('disables the business picker while businesses load', () => {
        renderStep({ isLoadingBusinesses: true });

        expect(screen.getByText('Loading businesses…')).toBeInTheDocument();
        expect(selectRoot('applicantBusinessId')).toHaveClass('ant-select-disabled');
    });

    it('enables the business picker once businesses have loaded', () => {
        renderStep();

        expect(screen.getByText('Select the business')).toBeInTheDocument();
        expect(selectRoot('applicantBusinessId')).not.toHaveClass('ant-select-disabled');
    });

    it('calls onSelectBusiness with the selected business id', async () => {
        renderStep();

        fireEvent.mouseDown(document.getElementById('applicantBusinessId')!);
        fireEvent.click(await screen.findByText('Jane Doe', { selector: '.ant-select-item-option-content' }));

        await waitFor(() => expect(onSelectBusiness).toHaveBeenCalledWith('APP-2'));
    });

    it('locks Authorized Person until an applicant is selected', () => {
        renderStep({ hasSelectedApplicant: false });

        expect(screen.getByPlaceholderText('Please select a business name to proceed')).toBeDisabled();
    });

    it('unlocks Authorized Person once an applicant is selected', () => {
        renderStep({ hasSelectedApplicant: true });

        expect(screen.getByPlaceholderText('Enter the authorized person')).toBeEnabled();
    });

    it('locks Authorized Person for self-signed entities', () => {
        renderStep({ hasSelectedApplicant: true, isAuthorizedPersonLocked: true }, { authorizedPerson: 'Jane Doe' });

        expect(screen.getByPlaceholderText('Enter the authorized person')).toBeDisabled();
        expect(screen.getByPlaceholderText('Enter the authorized person')).toHaveValue('Jane Doe');
    });

    it('shows the fetched and derived values from Formik', () => {
        renderStep({}, { applicationNumber: '1234567', brand: 'Peko', trademarkClass: 'Class 9', entityType: 'Private Limited' });

        expect(screen.getByDisplayValue('1234567')).toBeInTheDocument();
        expect(screen.getByDisplayValue('Peko')).toBeInTheDocument();
        expect(screen.getByDisplayValue('Class 9')).toBeInTheDocument();
        expect(screen.getByDisplayValue('Private Limited')).toBeInTheDocument();
    });
});
