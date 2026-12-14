// Test-only helper (not a *.test.* file, so the devDependencies allow-list doesn't match it).
/* eslint-disable import/no-extraneous-dependencies */
import { ReactNode } from 'react';

import { render } from '@testing-library/react';
import { Formik, FormikProps } from 'formik';
import { vi } from 'vitest';

type Values = Record<string, unknown>;

// Renders a step component inside Formik and exposes the live form so tests can
// assert the values a component writes (setFieldValue) and drive field changes.
export const renderWithFormik = (ui: ReactNode, initialValues: Values) => {
    const ref: { current: FormikProps<Values> | null } = { current: null };
    const utils = render(
        <Formik
            innerRef={f => {
                ref.current = f;
            }}
            initialValues={initialValues}
            onSubmit={vi.fn()}
        >
            {() => ui}
        </Formik>
    );
    return {
        ...utils,
        formik: () => ref.current as FormikProps<Values>,
        values: () => (ref.current as FormikProps<Values>).values as Record<string, any>,
    };
};
