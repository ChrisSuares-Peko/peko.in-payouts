import { fireEvent, render, screen } from '@testing-library/react';
import { Formik, useFormikContext } from 'formik';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { VendorBusiness } from '../../../apis';
import StartupIndiaForm1Step from '../../../components/startupIndia/StartupIndiaForm1Step';
import { StartupIndiaFormValues } from '../../../types/startupIndia';
import { EMPTY_STARTUP_INDIA_VALUES } from '../../../utils/startupIndiaForm';

vi.mock('@components/atomic/inputs/SelectInput', () => ({
    default: ({ name, handleChange }: { name: string; handleChange?: (value: string) => void }) => (
        <div>
            <button type="button" onClick={() => handleChange?.('12')}>
                {`${name} pick 12`}
            </button>
            <button type="button" onClick={() => handleChange?.('99')}>
                {`${name} pick 99`}
            </button>
        </div>
    ),
}));

vi.mock('@components/atomic/inputs/TextInput', () => ({
    default: ({ name, allowedInputKeys }: { name: string; allowedInputKeys?: (value: string) => string }) => (
        <input
            aria-label={name}
            onChange={(event) => {
                // Echo the filtered value so the test can read what the field would keep.
                event.currentTarget.dataset.filtered = allowedInputKeys ? allowedInputKeys(event.currentTarget.value) : event.currentTarget.value;
            }}
        />
    ),
}));

vi.mock('@components/atomic/inputs/TextAreaInput', () => ({ default: () => null }));
vi.mock('../../../components/startupIndia/StartupIndiaCategoriesSelect', () => ({ default: () => null }));
vi.mock('../../../components/vendorDirector/VendorDirectorSelect', () => ({ default: () => null }));

const ValuesProbe = () => {
    const { values } = useFormikContext<StartupIndiaFormValues>();
    return <output data-testid="sector">{values.sector}</output>;
};

const businesses = [
    { application_id: 11, business_name: 'Acme' },
    { application_id: 12, business_name: 'Beta' },
] as VendorBusiness[];

const onSelectBusiness = vi.fn();

const renderStep = () =>
    render(
        <Formik initialValues={{ ...EMPTY_STARTUP_INDIA_VALUES, industry: 'Analytics', sector: 'Data Science' }} onSubmit={() => {}}>
            <>
                <StartupIndiaForm1Step
                    businesses={businesses}
                    isLoadingBusinesses={false}
                    directorOptions={[]}
                    isLoadingDirectors={false}
                    onSelectBusiness={onSelectBusiness}
                    onSelectDirector={vi.fn()}
                    onAddDirector={vi.fn()}
                    isGenerating={false}
                />
                <ValuesProbe />
            </>
        </Formik>
    );

const filtered = (name: string, value: string) => {
    const input = screen.getByLabelText(name);
    fireEvent.change(input, { target: { value } });
    return input.dataset.filtered;
};

describe('StartupIndiaForm1Step', () => {
    beforeEach(() => {
        vi.clearAllMocks();
    });

    it('passes the picked business, or undefined for an unknown id', () => {
        renderStep();

        fireEvent.click(screen.getByRole('button', { name: 'businessApplicationId pick 12' }));
        fireEvent.click(screen.getByRole('button', { name: 'businessApplicationId pick 99' }));

        expect(onSelectBusiness).toHaveBeenNthCalledWith(1, businesses[1]);
        expect(onSelectBusiness).toHaveBeenNthCalledWith(2, undefined);
    });

    it('clears the sector when the industry changes', async () => {
        renderStep();
        expect(screen.getByTestId('sector')).toHaveTextContent('Data Science');

        fireEvent.click(screen.getByRole('button', { name: 'industry pick 12' }));

        expect(await screen.findByTestId('sector')).toHaveTextContent('');
    });

    it.each([
        ['+91 98765 43210', '9876543210'],
        ['09876543210', '9876543210'],
        ['98765-43210', '9876543210'],
        ['987654321099', '9876543210'],
        ['98765', '98765'],
    ])('normalises the mobile number %s to %s', (input, expected) => {
        renderStep();
        expect(filtered('mobileNumber', input)).toBe(expected);
    });

    it('strips spaces from the email and website', () => {
        renderStep();
        expect(filtered('emailId', ' a @b.com ')).toBe('a@b.com');
        expect(filtered('websiteLink', 'www. acme .com')).toBe('www.acme.com');
    });
});
