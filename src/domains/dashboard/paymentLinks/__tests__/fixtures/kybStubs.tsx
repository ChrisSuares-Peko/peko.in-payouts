import { ReactNode } from 'react';

import { useField } from 'formik';

interface FormikSelectStubProps {
    name: string;
    label: ReactNode;
    options: { value: string; label: string }[];
    isDisabled?: boolean;
}

export const FormikSelectStub = ({ name, label, options, isDisabled }: FormikSelectStubProps) => {
    const [field, meta, helpers] = useField<string>(name);
    return (
        <>
            <label htmlFor={name}>{label}</label>
            <select
                id={name}
                name={name}
                value={field.value}
                disabled={isDisabled}
                onChange={event => helpers.setValue(event.target.value)}
                onBlur={() => helpers.setTouched(true)}
            >
                <option value="">Select</option>
                {options.map(option => (
                    <option key={option.value} value={option.value}>
                        {option.label}
                    </option>
                ))}
            </select>
            {meta.touched && meta.error && <span>{meta.error}</span>}
        </>
    );
};

interface FormikDateStubProps {
    name: string;
    label: ReactNode;
    isDisabled?: boolean;
}

export const FormikDateStub = ({ name, label, isDisabled }: FormikDateStubProps) => {
    const [field, meta, helpers] = useField<string>(name);
    return (
        <>
            <label htmlFor={name}>{label}</label>
            <input
                id={name}
                name={name}
                value={field.value}
                disabled={isDisabled}
                onChange={event => helpers.setValue(event.target.value)}
                onBlur={() => helpers.setTouched(true)}
            />
            {meta.touched && meta.error && <span>{meta.error}</span>}
        </>
    );
};

interface ConfirmationModalStubProps {
    isOpen: boolean;
    title: string;
    description?: string;
    okText?: string;
    isLoading: boolean;
    handleSubmit: () => void;
    handleCancel: () => void;
}

export const ConfirmationModalStub = ({
    isOpen,
    title,
    description,
    okText,
    isLoading,
    handleSubmit,
    handleCancel,
}: ConfirmationModalStubProps) =>
    isOpen ? (
        <div role="dialog" aria-label={title}>
            <p>{description}</p>
            <button type="button" onClick={handleSubmit} disabled={isLoading}>
                {okText}
            </button>
            <button type="button" onClick={handleCancel}>
                No
            </button>
        </div>
    ) : null;
