import { ReactNode } from 'react';

import { render, screen } from '@testing-library/react';
import dayjs, { Dayjs } from 'dayjs';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import KybField from '../../../components/kybOnboarding/KybField';
import { fieldOf } from '../../fixtures/kyb';

const received = vi.hoisted(() => ({ props: {} as Record<string, unknown> }));

vi.mock('@components/atomic/inputs/TextInput', () => ({
    default: (props: Record<string, unknown> & { label: ReactNode }) => {
        received.props = { input: 'text', ...props };
        return <div>{props.label}</div>;
    },
}));
vi.mock('@components/atomic/inputs/TextAreaInput', () => ({
    default: (props: Record<string, unknown> & { label: ReactNode }) => {
        received.props = { input: 'textarea', ...props };
        return <div>{props.label}</div>;
    },
}));
vi.mock('@components/atomic/inputs/SelectInput', () => ({
    default: (props: Record<string, unknown> & { label: ReactNode }) => {
        received.props = { input: 'select', ...props };
        return <div>{props.label}</div>;
    },
}));
vi.mock('@components/atomic/inputs/DatePickerInput', () => ({
    default: (props: Record<string, unknown> & { label: ReactNode }) => {
        received.props = { input: 'date', ...props };
        return <div>{props.label}</div>;
    },
}));

const OPTIONS = Array.from({ length: 7 }, (_, index) => ({
    value: `OPTION_${index}`,
    label: `Option ${index}`,
}));

describe('KybField', () => {
    beforeEach(() => {
        received.props = {};
    });

    it('renders a text field with its rules', () => {
        render(
            <KybField
                field={fieldOf('businessPan', 'Business PAN', { uppercase: true, maxLength: 10 })}
                disabled={false}
            />
        );

        expect(received.props).toMatchObject({
            input: 'text',
            name: 'businessPan',
            type: 'text',
            placeholder: 'Enter Business PAN',
            isRequired: true,
            isDisabled: false,
            maxLength: 10,
            convertToUppercase: true,
            allowNumbersOnly: false,
            allowTwoDecimalsOnly: false,
            inputMode: undefined,
        });
    });

    it('keeps a digits-only field to digits and opens the number pad', () => {
        render(
            <KybField field={fieldOf('pincode', 'Pincode', { input: 'digits' })} disabled={false} />
        );

        expect(received.props).toMatchObject({ allowNumbersOnly: true, inputMode: 'numeric' });
    });

    it('keeps an amount field to two decimals and opens the decimal pad', () => {
        render(
            <KybField
                field={fieldOf('monthlyVolume', 'Monthly Volume', { input: 'decimal' })}
                disabled={false}
            />
        );

        expect(received.props).toMatchObject({
            allowTwoDecimalsOnly: true,
            allowNumbersOnly: false,
            inputMode: 'decimal',
        });
    });

    it('shows the hint next to the label', () => {
        render(
            <KybField
                field={fieldOf('cin', 'CIN', { hint: 'e.g. U12345MH2024PTC123456' })}
                disabled={false}
            />
        );

        expect(screen.getByText('CIN')).toBeInTheDocument();
        expect(screen.getByText('(e.g. U12345MH2024PTC123456)')).toBeInTheDocument();
    });

    it('renders a text area with its limit and the plain label', () => {
        render(
            <KybField
                field={fieldOf('businessDescription', 'Business Description', {
                    type: 'textarea',
                    required: false,
                    maxLength: 500,
                })}
                disabled
            />
        );

        expect(received.props).toMatchObject({
            input: 'textarea',
            label: 'Business Description',
            isRequired: false,
            isDisabled: true,
            maxLength: 500,
        });
    });

    it('makes a long list of options searchable', () => {
        render(
            <KybField
                field={fieldOf('category', 'Category', { type: 'select', options: OPTIONS })}
                disabled={false}
            />
        );

        expect(received.props).toMatchObject({
            input: 'select',
            options: OPTIONS,
            showSearch: true,
            optionFilterProp: 'children',
            allowClear: false,
        });
    });

    it('keeps a short list plain and lets an optional choice be cleared', () => {
        render(
            <KybField
                field={fieldOf('category', 'Category', {
                    type: 'select',
                    required: false,
                    options: OPTIONS.slice(0, 6),
                })}
                disabled={false}
            />
        );

        expect(received.props).toMatchObject({
            showSearch: false,
            optionFilterProp: undefined,
            allowClear: true,
        });
    });

    it('picks dates in the format the form stores and blocks future ones where asked', () => {
        render(
            <KybField
                field={fieldOf('incorporationDate', 'Date of Incorporation', {
                    type: 'date',
                    notAfterToday: true,
                })}
                disabled={false}
            />
        );

        const disabledDate = received.props.disabledDate as (current: Dayjs) => boolean;
        expect(received.props).toMatchObject({ input: 'date', format: 'DD/MM/YYYY' });
        expect(received.props.needConfirm).toBe(false);
        expect(disabledDate(dayjs())).toBe(false);
        expect(disabledDate(dayjs().subtract(1, 'day'))).toBe(false);
        expect(disabledDate(dayjs().add(1, 'day'))).toBe(true);
    });

    it('leaves every date open where future dates are allowed', () => {
        render(
            <KybField
                field={fieldOf('renewalDate', 'Renewal Date', { type: 'date' })}
                disabled={false}
            />
        );

        expect(received.props.disabledDate).toBeUndefined();
    });
});
