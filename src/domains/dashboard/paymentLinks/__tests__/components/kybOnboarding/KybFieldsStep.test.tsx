import { ComponentProps } from 'react';

import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

import KybFieldsStep from '../../../components/kybOnboarding/KybFieldsStep';
import { stepFields, toFormValues } from '../../../utils/kyb';
import {
    BASIC_INFORMATION_STEP,
    BUSINESS_DETAILS_STEP,
    COMPLETE_DETAILS,
} from '../../fixtures/kyb';

vi.mock('@components/atomic/inputs/SelectInput', async () => ({
    default: (await import('../../fixtures/kybStubs')).FormikSelectStub,
}));
vi.mock('@components/atomic/inputs/DatePickerInput', async () => ({
    default: (await import('../../fixtures/kybStubs')).FormikDateStub,
}));

const renderStep = (props: Partial<ComponentProps<typeof KybFieldsStep>> = {}) => {
    const step = props.step ?? BASIC_INFORMATION_STEP;
    const onBack = vi.fn();
    const onSubmit = vi.fn();
    const view = render(
        <KybFieldsStep
            step={step}
            initialValues={toFormValues(stepFields(step), null)}
            saving={false}
            onBack={onBack}
            onSubmit={onSubmit}
            {...props}
        />
    );
    return { ...view, onBack, onSubmit };
};

const inputOf = (placeholder: string) => screen.getByPlaceholderText(placeholder);
const buttonWithText = (text: string) => screen.getByText(text).closest('button') as HTMLElement;

describe('KybFieldsStep', () => {
    it('lays the step out in its groups', () => {
        renderStep({ step: BUSINESS_DETAILS_STEP });

        expect(screen.getByText('Business Profile')).toBeInTheDocument();
        expect(screen.getByText('Transactions')).toBeInTheDocument();
        expect(inputOf('Enter Business PAN')).toBeInTheDocument();
        expect(screen.getByLabelText('Date of Incorporation')).toBeInTheDocument();
        expect(inputOf('Enter Business Description')).toBeInTheDocument();
    });

    it('fills in the answers saved before', () => {
        renderStep({
            initialValues: toFormValues(
                stepFields(BASIC_INFORMATION_STEP),
                COMPLETE_DETAILS.basicInformation
            ),
        });

        expect(inputOf('Enter Merchant Name')).toHaveValue('Acme Traders');
        expect(inputOf('Enter Contact Number')).toHaveValue('9876543210');
        expect(screen.getByLabelText('Entity Type')).toHaveValue('PRIVATE_LIMITED');
    });

    it('names every missing answer and hands nothing over', async () => {
        const { onSubmit } = renderStep();

        fireEvent.click(buttonWithText('Continue'));

        expect(await screen.findByText('Please enter the merchant name')).toBeInTheDocument();
        expect(screen.getByText('Please enter the contact number')).toBeInTheDocument();
        expect(screen.getByText('Please select an entity type')).toBeInTheDocument();
        expect(onSubmit).not.toHaveBeenCalled();
    });

    it('flags an answer that does not fit once the field is left', async () => {
        renderStep();

        fireEvent.change(inputOf('Enter Contact Number'), { target: { value: '12345' } });
        fireEvent.blur(inputOf('Enter Contact Number'));

        expect(await screen.findByText('Please enter a valid contact number')).toBeInTheDocument();
    });

    it('hands the answers over once they are valid', async () => {
        const { onSubmit } = renderStep();

        fireEvent.change(inputOf('Enter Merchant Name'), { target: { value: 'Acme Traders' } });
        fireEvent.change(inputOf('Enter Contact Number'), {
            target: { value: '98765 43210' },
        });
        fireEvent.change(screen.getByLabelText('Entity Type'), {
            target: { value: 'PRIVATE_LIMITED' },
        });
        fireEvent.click(buttonWithText('Continue'));

        await waitFor(() => expect(onSubmit).toHaveBeenCalledTimes(1));
        expect(onSubmit.mock.calls[0][0]).toEqual({
            merchantName: 'Acme Traders',
            contactNumber: '9876543210',
            businessType: 'PRIVATE_LIMITED',
        });
    });

    it('writes the fields the server marks as upper case in upper case', () => {
        renderStep({ step: BUSINESS_DETAILS_STEP });

        fireEvent.change(inputOf('Enter Business PAN'), { target: { value: 'abcde1234f' } });

        expect(inputOf('Enter Business PAN')).toHaveValue('ABCDE1234F');
    });

    it('lets an optional field be left empty', async () => {
        const { onSubmit } = renderStep({
            step: BUSINESS_DETAILS_STEP,
            initialValues: {
                businessPan: 'ABCDE1234F',
                incorporationDate: '15/04/2020',
                businessDescription: '',
            },
        });

        fireEvent.click(buttonWithText('Continue'));

        await waitFor(() => expect(onSubmit).toHaveBeenCalledTimes(1));
    });

    it('goes back with what was typed so far', () => {
        const { onBack, onSubmit } = renderStep();

        fireEvent.change(inputOf('Enter Merchant Name'), { target: { value: 'Acme' } });
        fireEvent.click(buttonWithText('Back'));

        expect(onBack).toHaveBeenCalledWith({
            merchantName: 'Acme',
            contactNumber: '',
            businessType: '',
        });
        expect(onSubmit).not.toHaveBeenCalled();
    });

    it('locks the step while it saves', () => {
        renderStep({ saving: true });

        expect(inputOf('Enter Merchant Name')).toBeDisabled();
        expect(screen.getByLabelText('Entity Type')).toBeDisabled();
        expect(buttonWithText('Back')).toBeDisabled();
        expect(buttonWithText('Continue')).toHaveClass('ant-btn-loading');
    });
});
