import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { Formik, useFormikContext } from 'formik';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { VendorBusiness } from '../../../apis';
import IecApplicationDetailsStep from '../../../components/iec/IecApplicationDetailsStep';
import { IecApplicantDetailsValues } from '../../../types';
import { EMPTY_IEC_VALUES } from '../../../utils/iecForm';

// Inputs are stubbed so the test drives the step's own rules (business lookup, sector-gated
// detail fields and clearing) rather than antd's Select internals.
vi.mock('@components/atomic/inputs/SelectInput', () => ({
    default: (props: { name: string; handleChange?: (v: string) => void }) => (
        <div>
            <button type="button" onClick={() => props.handleChange?.('556')}>
                pick {props.name}
            </button>
            <button type="button" onClick={() => props.handleChange?.('999')}>
                pick unknown {props.name}
            </button>
        </div>
    ),
}));

vi.mock('@components/atomic/inputs/MultiSelectInput', () => ({
    default: (props: { name: string }) => <div data-testid={`multi-${props.name}`} />,
}));

vi.mock('../../../components/iec/IecFreeTextTagsInput', () => ({
    default: (props: { name: string }) => <div data-testid={`tags-${props.name}`} />,
}));

vi.mock('../../../components/vendorDirector/VendorDirectorSelect', () => ({
    default: () => <div data-testid="director-select" />,
}));

const businesses = [
    { application_id: 555, business_name: 'Peko Pvt Ltd', constitution: 'Private Limited Company' },
    { application_id: 556, business_name: 'Other Co', constitution: 'Trust' },
] as VendorBusiness[];

const onSelectBusiness = vi.fn();

const ValuesProbe = () => {
    const { values, setFieldValue } = useFormikContext<IecApplicantDetailsValues>();
    return (
        <>
            <output data-testid="values">{JSON.stringify(values)}</output>
            <button type="button" onClick={() => setFieldValue('preferredSectors', [])}>
                clear sectors
            </button>
        </>
    );
};

const renderStep = (initial: Partial<IecApplicantDetailsValues> = {}) =>
    render(
        <Formik initialValues={{ ...EMPTY_IEC_VALUES, ...initial }} onSubmit={() => {}}>
            <>
                <IecApplicationDetailsStep
                    businessOptions={[]}
                    businesses={businesses}
                    isLoadingBusinesses={false}
                    importExportOptions={[]}
                    isLoadingImportExportOptions={false}
                    directorOptions={[]}
                    isLoadingDirectors={false}
                    onSelectBusiness={onSelectBusiness}
                    onSelectDirector={vi.fn()}
                    onAddDirector={vi.fn()}
                />
                <ValuesProbe />
            </>
        </Formik>
    );

const formValues = () => JSON.parse(screen.getByTestId('values').textContent!) as IecApplicantDetailsValues;

describe('IecApplicationDetailsStep', () => {
    beforeEach(() => {
        vi.clearAllMocks();
    });

    describe('business', () => {
        it('passes the matching business to onSelectBusiness', () => {
            renderStep();

            fireEvent.click(screen.getByRole('button', { name: 'pick businessApplicationId' }));

            expect(onSelectBusiness).toHaveBeenCalledWith(businesses[1]);
        });

        it('passes undefined when the picked business is not in the list', () => {
            renderStep();

            fireEvent.click(screen.getByRole('button', { name: 'pick unknown businessApplicationId' }));

            expect(onSelectBusiness).toHaveBeenCalledWith(undefined);
        });
    });

    describe('preferred sectors', () => {
        it('hides every detail field when no sector is selected', () => {
            renderStep();

            expect(screen.queryByTestId('multi-importDetails')).not.toBeInTheDocument();
            expect(screen.queryByTestId('multi-exportDetails')).not.toBeInTheDocument();
            expect(screen.queryByTestId('tags-othersDetails')).not.toBeInTheDocument();
        });

        it('shows only the detail fields for the selected sectors', () => {
            renderStep({ preferredSectors: ['Import', 'Others'] });

            expect(screen.getByTestId('multi-importDetails')).toBeInTheDocument();
            expect(screen.queryByTestId('multi-exportDetails')).not.toBeInTheDocument();
            expect(screen.getByTestId('tags-othersDetails')).toBeInTheDocument();
        });

        it('clears stale details for sectors that are not selected', async () => {
            renderStep({
                preferredSectors: ['Export'],
                importDetails: ['Rice'],
                exportDetails: ['Tea'],
                othersDetails: ['Misc'],
            });

            await waitFor(() => expect(formValues().importDetails).toEqual([]));
            expect(formValues().othersDetails).toEqual([]);
            expect(formValues().exportDetails).toEqual(['Tea']);
        });

        it('clears every detail list once all sectors are deselected', async () => {
            renderStep({
                preferredSectors: ['Import', 'Export', 'Others'],
                importDetails: ['Rice'],
                exportDetails: ['Tea'],
                othersDetails: ['Misc'],
            });
            expect(formValues().importDetails).toEqual(['Rice']);

            fireEvent.click(screen.getByRole('button', { name: 'clear sectors' }));

            await waitFor(() => expect(formValues().importDetails).toEqual([]));
            expect(formValues().exportDetails).toEqual([]);
            expect(formValues().othersDetails).toEqual([]);
        });
    });
});
