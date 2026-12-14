import { fireEvent, render, screen } from '@testing-library/react';
import { Formik } from 'formik';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import StartupIndiaCategoriesSelect from '../../../components/startupIndia/StartupIndiaCategoriesSelect';

const mockDispatch = vi.fn();

vi.mock('@src/hooks/store', () => ({
    useAppDispatch: () => mockDispatch,
}));

vi.mock('@src/slices/apiSlice', () => ({
    showToast: (payload: unknown) => ({ type: 'api/showToast', payload }),
}));

vi.mock('antd', async (importOriginal) => ({
    ...(await importOriginal<typeof import('antd')>()),
    Select: ({ value, onChange }: { value: string[]; onChange: (next: string[]) => void }) => (
        <div>
            <output data-testid="selected">{value.join('|')}</output>
            <button type="button" onClick={() => onChange([...value, 'SaaS'])}>
                add one
            </button>
        </div>
    ),
}));

const renderWith = (categories: string[]) =>
    render(
        <Formik initialValues={{ categories }} onSubmit={() => {}}>
            <StartupIndiaCategoriesSelect />
        </Formik>
    );

describe('StartupIndiaCategoriesSelect', () => {
    beforeEach(() => {
        vi.clearAllMocks();
    });

    it('accepts a category under the limit', async () => {
        renderWith(['Mobile', 'Platform']);

        fireEvent.click(screen.getByRole('button', { name: 'add one' }));

        expect(await screen.findByText('Mobile|Platform|SaaS')).toBeInTheDocument();
        expect(mockDispatch).not.toHaveBeenCalled();
    });

    it('refuses a sixth category with a warning', () => {
        renderWith(['A', 'B', 'C', 'D', 'E']);

        fireEvent.click(screen.getByRole('button', { name: 'add one' }));

        expect(screen.getByTestId('selected')).toHaveTextContent('A|B|C|D|E');
        expect(mockDispatch).toHaveBeenCalledWith({
            type: 'api/showToast',
            payload: { description: 'Only 5 can be selected', variant: 'warning' },
        });
    });
});
