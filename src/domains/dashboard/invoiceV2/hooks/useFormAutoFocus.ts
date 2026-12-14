import { useCallback, useRef } from 'react';

import * as Yup from 'yup';

interface UseFormAutoFocusOptions {
    schema: Yup.ObjectSchema<any>;
}

/**
 * Custom hook to handle auto-focus on first error field in Formik forms
 * Automatically extracts required fields from the Yup schema
 * @param options - Configuration object with Yup schema
 * @returns Function to handle form submission with auto-focus on error
 */
export const useFormAutoFocus = (options: UseFormAutoFocusOptions) => {
    const { schema } = options;
    const formikRef = useRef<any>(null);

    const setFormikRef = (ref: any) => {
        formikRef.current = ref;
    };

    const handleFormSubmitWithAutoFocus = useCallback(
        (
            handleSubmit: () => void,
            setFieldTouched: (field: string, isTouched: boolean) => void,
            values: any
        ) => {
            try {
                // Validate form. context mirrors Formik's own default (the form values
                // themselves) so cross-branch `$invoice.isCashSale` refs resolve the same
                // way here as they do in Formik's internal validationSchema run.
                schema.validateSync(values, { abortEarly: false, context: values });
                // If validation passes, submit
                handleSubmit();
            } catch (error: any) {
                // Find first field with error and focus it
                const errorFields = error.inner || [];

                // Mark every invalid field as touched to show errors
                errorFields.forEach(({ path }: { path: string }) => {
                    if (path) setFieldTouched(path, true);
                });
                if (errorFields.length > 0) {
                    // Focus the field after a small delay to ensure render is complete
                    setTimeout(() => {
                        const findInput = (path: string): HTMLInputElement | null => {
                            const byName = document.querySelector(
                                `input[name="${path}"], textarea[name="${path}"]`
                            ) as HTMLInputElement | null;
                            if (byName) return byName;
                            // Ant Design Select / DatePicker: id is set to the field name
                            const el = document.getElementById(path);
                            if (!el) return null;
                            return el.tagName === 'INPUT'
                                ? (el as HTMLInputElement)
                                : (el.querySelector('input') as HTMLInputElement | null);
                        };

                        // Schema order isn't page order (e.g. a credit note's Reason sits above
                        // the dates), and some errors have no focusable input. Pick the topmost
                        // invalid field that is actually on the page.
                        const inputs = errorFields
                            .map(({ path }: { path: string }) => (path ? findInput(path) : null))
                            .filter((el: HTMLInputElement | null): el is HTMLInputElement => !!el);
                        const input = inputs.sort(
                            (a: HTMLElement, b: HTMLElement) =>
                                a.getBoundingClientRect().top - b.getBoundingClientRect().top
                        )[0];

                        if (input) {
                            input.focus();
                            input.scrollIntoView({ behavior: 'smooth', block: 'center' });
                        }
                    }, 100);
                }
            }
        },
        [schema]
    );

    return {
        setFormikRef,
        handleFormSubmitWithAutoFocus,
        formikRef,
    };
};
