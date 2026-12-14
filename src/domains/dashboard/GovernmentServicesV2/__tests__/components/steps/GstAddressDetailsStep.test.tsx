import { fireEvent, render, screen } from '@testing-library/react';
import { Formik } from 'formik';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { GstJurisdictionOption } from '../../../apis';
import GstAddressDetailsStep from '../../../components/steps/GstAddressDetailsStep';
import { GstApplicationValues } from '../../../types';
import { EMPTY_GST_VALUES } from '../../../utils/gstForm';

// antd Select interactions are slow when the suite runs under parallel load.
vi.setConfig({ testTimeout: 30000 });

const STATES = [
    { label: 'Karnataka', value: 'Karnataka' },
    { label: 'Maharashtra', value: 'Maharashtra' },
];
const NONE: GstJurisdictionOption[] = [];
const CIRCLES: GstJurisdictionOption[] = [
    { label: 'Circle 1', value: 'C1' },
    { label: 'Circle 2', value: 'C2' },
];
const SINGLE: GstJurisdictionOption[] = [{ label: 'Only One', value: 'X1' }];

const setFieldValueSpy = vi.fn();
const onPincodeChange = vi.fn();

interface RenderOptions {
    values?: Partial<GstApplicationValues>;
    circleOptions?: GstJurisdictionOption[];
    commissionerateOptions?: GstJurisdictionOption[];
    divisionOptions?: GstJurisdictionOption[];
    rangeOptions?: GstJurisdictionOption[];
    isLookingUpJurisdiction?: boolean;
}

const renderStep = ({
    values = {},
    circleOptions = NONE,
    commissionerateOptions = NONE,
    divisionOptions = NONE,
    rangeOptions = NONE,
    isLookingUpJurisdiction = false,
}: RenderOptions = {}) =>
    render(
        <Formik initialValues={{ ...EMPTY_GST_VALUES, ...values }} onSubmit={vi.fn()}>
            {(formik) => (
                <>
                    <output data-testid="circle-value">{`${formik.values.circleId}|${formik.values.circle}`}</output>
                    <output data-testid="pincode-value">{formik.values.pincode}</output>
                    <GstAddressDetailsStep
                        values={formik.values}
                        setFieldValue={(field, value) => {
                            setFieldValueSpy(field, value);
                            return formik.setFieldValue(field, value);
                        }}
                        statesOptions={STATES}
                        circleOptions={circleOptions}
                        commissionerateOptions={commissionerateOptions}
                        divisionOptions={divisionOptions}
                        rangeOptions={rangeOptions}
                        isLookingUpJurisdiction={isLookingUpJurisdiction}
                        onPincodeChange={onPincodeChange}
                    />
                </>
            )}
        </Formik>
    );

const selectRoot = (id: string) => document.getElementById(id)!.closest('.ant-select') as HTMLElement;

describe('GstAddressDetailsStep', () => {
    beforeEach(() => {
        vi.clearAllMocks();
    });

    it('renders the address fields with disabled jurisdiction selects before a lookup', () => {
        renderStep();

        ['GST Applying State', 'Pincode', 'District', 'Circle', 'Commissionerate', 'Division', 'Range', 'Address'].forEach(
            (label) => expect(screen.getByText(label, { selector: 'label, label *' })).toBeInTheDocument()
        );
        ['circleId', 'commissionerateId', 'divisionId', 'rangeId'].forEach((id) =>
            expect(selectRoot(id)).toHaveClass('ant-select-disabled')
        );
        expect(screen.getAllByText('Enter pincode first')).toHaveLength(4);
        expect(screen.getByPlaceholderText('Auto-filled from pincode')).toBeDisabled();
        expect(screen.queryByText('Electricity Board', { selector: 'label, label *' })).not.toBeInTheDocument();
        expect(screen.queryByText(/Multiple jurisdiction options/)).not.toBeInTheDocument();
    });

    it('shows a looking-up placeholder while the jurisdiction lookup runs', () => {
        renderStep({ isLookingUpJurisdiction: true });

        expect(screen.getAllByText('Looking up…')).toHaveLength(4);
    });

    it('keeps only digits in the pincode and forwards it to onPincodeChange', () => {
        renderStep();

        fireEvent.change(screen.getByPlaceholderText('e.g., 110001'), { target: { value: '56a001' } });

        expect(screen.getByTestId('pincode-value')).toHaveTextContent('56001');
        expect(onPincodeChange).toHaveBeenCalledWith('56001');
    });

    it('enables a jurisdiction select with options and writes the matching display name', async () => {
        renderStep({ circleOptions: CIRCLES });

        expect(selectRoot('circleId')).not.toHaveClass('ant-select-disabled');
        expect(screen.getByText(/Multiple jurisdiction options were found/)).toBeInTheDocument();

        fireEvent.mouseDown(document.getElementById('circleId')!);
        fireEvent.click(await screen.findByText('Circle 2', { selector: '.ant-select-item-option-content' }));

        expect(screen.getByTestId('circle-value')).toHaveTextContent('C2|Circle 2');
        expect(setFieldValueSpy).toHaveBeenCalledWith('circle', 'Circle 2');
    });

    it.each(['commissionerateOptions', 'divisionOptions', 'rangeOptions'])(
        'shows the multiple-options hint when %s has more than one option',
        (prop) => {
            renderStep({ [prop]: CIRCLES });

            expect(screen.getByText(/Multiple jurisdiction options were found/)).toBeInTheDocument();
        }
    );

    it('does not show the multiple-options hint for single options', () => {
        renderStep({
            circleOptions: SINGLE,
            commissionerateOptions: SINGLE,
            divisionOptions: SINGLE,
            rangeOptions: SINGLE,
        });

        expect(screen.queryByText(/Multiple jurisdiction options/)).not.toBeInTheDocument();
        expect(selectRoot('rangeId')).not.toHaveClass('ant-select-disabled');
    });

    it('wires the commissionerate, division and range handlers to their name fields', async () => {
        renderStep({ commissionerateOptions: SINGLE, divisionOptions: SINGLE, rangeOptions: SINGLE });

        const pick = async (id: string) => {
            fireEvent.mouseDown(document.getElementById(id)!);
            const options = await screen.findAllByText('Only One', { selector: '.ant-select-item-option-content' });
            fireEvent.click(options[options.length - 1]);
        };
        await pick('commissionerateId');
        await pick('divisionId');
        await pick('rangeId');

        expect(setFieldValueSpy).toHaveBeenCalledWith('commissionerate', 'Only One');
        expect(setFieldValueSpy).toHaveBeenCalledWith('division', 'Only One');
        expect(setFieldValueSpy).toHaveBeenCalledWith('range', 'Only One');
    });

    it('shows the Maharashtra-only fields when Maharashtra is the applying state', () => {
        renderStep({ values: { gstApplyingState: 'Maharashtra' } });

        expect(screen.getByText('Electricity Board', { selector: 'label, label *' })).toBeInTheDocument();
        expect(screen.getByPlaceholderText('Enter the CA number')).toBeInTheDocument();
    });

    it('reveals the Maharashtra-only fields after selecting Maharashtra', async () => {
        renderStep();

        fireEvent.mouseDown(document.getElementById('gstApplyingState')!);
        fireEvent.click(await screen.findByText('Maharashtra', { selector: '.ant-select-item-option-content' }));

        expect(await screen.findByText('Electricity Board', { selector: 'label, label *' })).toBeInTheDocument();
    });
});
