import { fireEvent, render, screen } from '@testing-library/react';
import { Formik, useField, useFormikContext } from 'formik';
import { describe, expect, it, vi } from 'vitest';

import UdyamNicCodeRows from '../../../components/udyam/UdyamNicCodeRows';
import { UdyamNicCode, UdyamValues } from '../../../types';
import { NicTree } from '../../../utils/nicCatalogue';
import { EMPTY_UDYAM_VALUES } from '../../../utils/udyamForm';

// Each select shows its options and disabled state, and a button picks its first option the way
// the real SelectInput would (set the field, then call handleChange).
vi.mock('@components/atomic/inputs/SelectInput', () => ({
    default: function MockSelect(props: {
        name: string;
        options: { value: string }[];
        isDisabled?: boolean;
        handleChange?: (value: string) => void;
    }) {
        const [, , helpers] = useField(props.name);
        return (
            <div>
                <span>
                    {props.name}:{props.isDisabled ? 'disabled' : 'enabled'}:{props.options.map((o) => o.value).join(',')}
                </span>
                <button
                    type="button"
                    onClick={() => {
                        helpers.setValue(props.options[0]?.value);
                        props.handleChange?.(props.options[0]?.value);
                    }}
                >
                    pick {props.name}
                </button>
            </div>
        );
    },
}));

const tree: NicTree = {
    '1-Manufacturing': { '10-Food': { '1050-Dairy': ['10501-Milk'] } },
    '2-Services': { '62-IT': { '6201-Software': ['62011-Apps'] } },
};

const ValuesProbe = () => {
    const { values } = useFormikContext<UdyamValues>();
    return <output data-testid="nic">{JSON.stringify(values.nicCodes)}</output>;
};

const renderRows = (nicCodes: UdyamNicCode[], props: { isDisabled?: boolean; isLoading?: boolean } = {}) =>
    render(
        <Formik initialValues={{ ...EMPTY_UDYAM_VALUES, nicCodes }} onSubmit={() => {}}>
            <>
                <UdyamNicCodeRows tree={tree} isLoading={props.isLoading ?? false} isDisabled={props.isDisabled} />
                <ValuesProbe />
            </>
        </Formik>
    );

const nic = () => JSON.parse(screen.getByTestId('nic').textContent ?? '[]');
const full: UdyamNicCode = { activity: '1-Manufacturing', nic2: '10-Food', nic4: '1050-Dairy', nic5: '10501-Milk' };

describe('UdyamNicCodeRows', () => {
    it('locks each level until its parent is chosen', () => {
        renderRows([{ activity: '1-Manufacturing', nic2: '', nic4: '', nic5: '' }]);

        expect(screen.getByText('nicCodes.0.activity:enabled:1-Manufacturing,2-Services')).toBeInTheDocument();
        expect(screen.getByText('nicCodes.0.nic2:enabled:10-Food')).toBeInTheDocument();
        expect(screen.getByText('nicCodes.0.nic4:disabled:')).toBeInTheDocument();
        expect(screen.getByText('nicCodes.0.nic5:disabled:')).toBeInTheDocument();
    });

    it('locks the activity while the tree loads', () => {
        renderRows([{ activity: '', nic2: '', nic4: '', nic5: '' }], { isLoading: true });
        expect(screen.getByText(/^nicCodes\.0\.activity:disabled/)).toBeInTheDocument();
    });

    it('clears the lower codes when the activity changes', () => {
        renderRows([full]);

        fireEvent.click(screen.getByRole('button', { name: 'pick nicCodes.0.activity' }));

        expect(nic()).toEqual([{ activity: '1-Manufacturing', nic2: '', nic4: '', nic5: '' }]);
    });

    it('clears the 4- and 5-digit codes when the 2-digit code changes', () => {
        renderRows([full]);

        fireEvent.click(screen.getByRole('button', { name: 'pick nicCodes.0.nic2' }));

        expect(nic()).toEqual([{ activity: '1-Manufacturing', nic2: '10-Food', nic4: '', nic5: '' }]);
    });

    it('clears the 5-digit code when the 4-digit code changes', () => {
        renderRows([full]);

        fireEvent.click(screen.getByRole('button', { name: 'pick nicCodes.0.nic4' }));

        expect(nic()).toEqual([{ ...full, nic5: '' }]);
    });

    it('adds an empty row and removes rows only while more than one exists', () => {
        renderRows([full]);
        expect(screen.queryByRole('button', { name: /Remove/ })).not.toBeInTheDocument();

        fireEvent.click(screen.getByRole('button', { name: /Add NIC Code/ }));
        expect(nic()).toEqual([full, { activity: '', nic2: '', nic4: '', nic5: '' }]);

        fireEvent.click(screen.getAllByRole('button', { name: /Remove/ })[0]);
        expect(nic()).toEqual([{ activity: '', nic2: '', nic4: '', nic5: '' }]);
    });

    it('offers no add or remove when disabled', () => {
        renderRows([full, full], { isDisabled: true });

        expect(screen.queryByRole('button', { name: /Add NIC Code/ })).not.toBeInTheDocument();
        expect(screen.queryByRole('button', { name: /Remove/ })).not.toBeInTheDocument();
        expect(screen.getByText(/^nicCodes\.1\.nic5:disabled/)).toBeInTheDocument();
    });
});
