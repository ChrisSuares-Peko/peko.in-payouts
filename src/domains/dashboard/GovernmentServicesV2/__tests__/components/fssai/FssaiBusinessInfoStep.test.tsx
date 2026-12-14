import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { Formik, useFormikContext } from 'formik';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { VendorBusiness } from '../../../apis';
import { FssaiKindOfBusinessRow } from '../../../apis/fssai';
import FssaiBusinessInfoStep from '../../../components/fssai/FssaiBusinessInfoStep';
import { FssaiApplicantDetailsValues } from '../../../types';
import { EMPTY_FSSAI_VALUES } from '../../../utils/fssaiForm';

// Formik-bound inputs are stubbed — this test only covers the step's own rules.
vi.mock('@components/atomic/inputs/SelectInput', () => ({
    default: ({ name, handleChange }: { name: string; handleChange?: (value: string) => void }) => (
        <button type="button" onClick={() => handleChange?.('501')}>
            select:{name}
        </button>
    ),
}));

vi.mock('@components/atomic/inputs/TextInput', () => ({
    default: ({ name }: { name: string }) => <span>input:{name}</span>,
}));

vi.mock('../../../components/vendorDirector/VendorDirectorSelect', () => ({
    default: () => <span>director-select</span>,
}));

const ValuesProbe = () => {
    const { values } = useFormikContext<FssaiApplicantDetailsValues>();
    return <output data-testid="values">{JSON.stringify(values)}</output>;
};

const businesses = [
    { application_id: 500, business_name: 'Acme Foods' },
    { application_id: 501, business_name: 'Beta Bakes' },
] as VendorBusiness[];

const kindOfBusinessRows: FssaiKindOfBusinessRow[] = [
    { id: 'retailer', type: 'Trade/Retail', category: 'Retailer', tier: 't' },
    { id: 'hotel', type: 'Food services', category: 'Hotel', tier: 't' },
];

const onSelectBusiness = vi.fn();

const renderStep = (initial: Partial<FssaiApplicantDetailsValues>, props: { filingMethod?: string; selectedKindOfBusinessIds?: string[] } = {}) =>
    render(
        <Formik initialValues={{ ...EMPTY_FSSAI_VALUES, ...initial }} onSubmit={() => {}}>
            <>
                <FssaiBusinessInfoStep
                    businessOptions={[]}
                    businesses={businesses}
                    isLoadingBusinesses={false}
                    onSelectBusiness={onSelectBusiness}
                    directorOptions={[]}
                    isLoadingDirectors={false}
                    onSelectDirector={vi.fn()}
                    onAddDirector={vi.fn()}
                    selectedKindOfBusinessIds={props.selectedKindOfBusinessIds ?? []}
                    kindOfBusinessRows={kindOfBusinessRows}
                    onOpenKindOfBusiness={vi.fn()}
                    selectedFoodProducts={[]}
                    onOpenFoodProducts={vi.fn()}
                    onRemoveFoodProduct={vi.fn()}
                    filingMethod={props.filingMethod ?? 'Online'}
                    isPanVerifying={false}
                    isPanVerified={false}
                    onPanChange={vi.fn()}
                />
                <ValuesProbe />
            </>
        </Formik>
    );

const readValues = (): FssaiApplicantDetailsValues => JSON.parse(screen.getByTestId('values').textContent ?? '{}');

describe('FssaiBusinessInfoStep', () => {
    beforeEach(() => {
        vi.clearAllMocks();
    });

    it('forces a single year and asks for PAN when filing Tatkal', async () => {
        renderStep({ numberOfYears: '3' }, { filingMethod: 'Tatkal' });

        await waitFor(() => expect(readValues().numberOfYears).toBe('1'));
        expect(screen.getByText('input:pan')).toBeInTheDocument();
    });

    it('keeps the chosen years and hides PAN for Online filing', () => {
        renderStep({ numberOfYears: '3' });

        expect(readValues().numberOfYears).toBe('3');
        expect(screen.queryByText('input:pan')).not.toBeInTheDocument();
    });

    it('passes the business matching the picked option to the parent', () => {
        renderStep({});

        fireEvent.click(screen.getByRole('button', { name: 'select:businessApplicationId' }));

        expect(onSelectBusiness).toHaveBeenCalledWith(businesses[1]);
    });

    it('shows tags only for known categories and removes one on close', async () => {
        const { container } = renderStep({}, { selectedKindOfBusinessIds: ['retailer', 'unknown', 'hotel'] });

        expect(screen.getByText('Retailer')).toBeInTheDocument();
        expect(screen.getByText('Hotel')).toBeInTheDocument();
        expect(container.querySelectorAll('.ant-tag')).toHaveLength(2);

        fireEvent.click(container.querySelectorAll('.ant-tag-close-icon')[0]);

        await waitFor(() => expect(readValues().kindOfBusinessIds).toEqual(['unknown', 'hotel']));
    });
});
