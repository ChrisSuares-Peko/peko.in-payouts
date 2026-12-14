import { fireEvent, render, screen } from '@testing-library/react';
import { Formik } from 'formik';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { HsnCodeResult } from '../../../apis';
import GstInformationStep from '../../../components/steps/GstInformationStep';
import { GstApplicationValues } from '../../../types';
import { EMPTY_GST_VALUES } from '../../../utils/gstForm';

// antd Select interactions are slow when the suite runs under parallel load.
vi.setConfig({ testTimeout: 30000 });

const onHsnSearch = vi.fn();
const onHsnSelectionChange = vi.fn();

const SEARCH_RESULTS: HsnCodeResult[] = [{ code: '1002', description: 'Rye', display: 'HSN - 1002 - Rye' }];
const NO_RESULTS: HsnCodeResult[] = [];

interface RenderOptions {
    values?: Partial<GstApplicationValues>;
    hsnSearchResults?: HsnCodeResult[];
    isSearchingHsn?: boolean;
    hsnSelectedCodes?: string[];
}

const renderStep = ({
    values = {},
    hsnSearchResults = NO_RESULTS,
    isSearchingHsn = false,
    hsnSelectedCodes = [],
}: RenderOptions = {}) =>
    render(
        <Formik initialValues={{ ...EMPTY_GST_VALUES, ...values }} onSubmit={vi.fn()}>
            {(formik) => (
                <>
                    <output data-testid="nature-value">{formik.values.natureOfBusinessActivity.join('|')}</output>
                    <output data-testid="rule-value">{formik.values.registrationUnderRule14A}</output>
                    <GstInformationStep
                        values={formik.values}
                        hsnSearchResults={hsnSearchResults}
                        isSearchingHsn={isSearchingHsn}
                        onHsnSearch={onHsnSearch}
                        hsnSelectedCodes={hsnSelectedCodes}
                        onHsnSelectionChange={onHsnSelectionChange}
                    />
                </>
            )}
        </Formik>
    );

// The HSN/SAC selects are raw antd Selects under a plain Text label (no form item).
const selectAfter = (labelText: RegExp) =>
    screen.getByText(labelText).parentElement!.querySelector('.ant-select') as HTMLElement;

// MultiSelectInput sets no id on its Select, so locate it through its form-item label.
const natureSelect = () =>
    screen
        .getByText('Nature Of Business Activity', { selector: 'label, label *' })
        .closest('.ant-form-item')!
        .querySelector('.ant-select') as HTMLElement;

describe('GstInformationStep', () => {
    beforeEach(() => {
        vi.clearAllMocks();
    });

    it('renders the fields, the Rule 14A help text and the disabled SAC select', () => {
        renderStep();

        expect(screen.getByText('Nature Of Business Activity', { selector: 'label, label *' })).toBeInTheDocument();
        expect(screen.getByText('Option For Registration Under Rule 14A', { exact: false })).toBeInTheDocument();
        expect(screen.getByText(/Aadhaar Authentication is mandatory/)).toBeInTheDocument();
        expect(selectAfter(/Top 5 — Services \(SAC\)/)).toHaveClass('ant-select-disabled');
        expect(selectAfter(/Top 5 — Goods \(HSN\)/)).not.toHaveClass('ant-select-disabled');
        expect(screen.getByText('0/5 selected')).toBeInTheDocument();
        expect(screen.queryByText('Please specify', { selector: 'label, label *' })).not.toBeInTheDocument();
    });

    it('selects a business activity and reveals the Others text field', async () => {
        renderStep();

        fireEvent.mouseDown(natureSelect().querySelector('.ant-select-selector')!);
        fireEvent.click(await screen.findByText('Import', { selector: '.ant-select-item-option-content' }));
        expect(screen.getByTestId('nature-value')).toHaveTextContent('Import');

        // 'Others' is past antd's virtual-list window in jsdom — filter to bring it into view.
        fireEvent.change(natureSelect().querySelector('input')!, { target: { value: 'Others' } });
        fireEvent.click(await screen.findByText('Others', { selector: '.ant-select-item-option-content' }));
        expect(screen.getByTestId('nature-value')).toHaveTextContent('Import|Others');
        expect(await screen.findByText('Please specify', { selector: 'label, label *' })).toBeInTheDocument();
    });

    it('shows the Others text field when Others is already selected', () => {
        renderStep({ values: { natureOfBusinessActivity: ['Others'] } });

        expect(screen.getByPlaceholderText('Describe the other business activity')).toBeInTheDocument();
    });

    it('sets the Rule 14A choice', () => {
        renderStep();

        fireEvent.click(screen.getByLabelText('Yes'));
        expect(screen.getByTestId('rule-value')).toHaveTextContent('Yes');
    });

    it('forwards HSN search text and shows search results and already-selected codes as options', async () => {
        renderStep({
            values: { hsnItems: [{ code: '1001', description: 'Wheat' }] },
            hsnSearchResults: SEARCH_RESULTS,
            hsnSelectedCodes: ['1001'],
        });

        expect(screen.getByText('1/5 selected')).toBeInTheDocument();
        const hsnSelect = selectAfter(/Top 5 — Goods \(HSN\)/);
        const input = hsnSelect.querySelector('input') as HTMLInputElement;
        fireEvent.mouseDown(hsnSelect.querySelector('.ant-select-selector')!);
        fireEvent.change(input, { target: { value: 'rye' } });
        expect(onHsnSearch).toHaveBeenCalledWith('rye');

        expect(
            await screen.findByText('HSN - 1002 - Rye', { selector: '.ant-select-item-option-content' })
        ).toBeInTheDocument();
        expect(
            screen.getAllByText('HSN - 1001 - Wheat', { exact: false }).length
        ).toBeGreaterThan(0);

        fireEvent.click(screen.getByText('HSN - 1002 - Rye', { selector: '.ant-select-item-option-content' }));
        expect(onHsnSelectionChange).toHaveBeenCalledWith(['1001', '1002'], expect.anything());
    });

    it('shows a searching message while HSN search is running', async () => {
        renderStep({ isSearchingHsn: true });

        fireEvent.mouseDown(selectAfter(/Top 5 — Goods \(HSN\)/).querySelector('.ant-select-selector')!);
        expect(await screen.findByText('Searching…')).toBeInTheDocument();
    });

    it('prompts to type when there are no HSN results', async () => {
        renderStep();

        fireEvent.mouseDown(selectAfter(/Top 5 — Goods \(HSN\)/).querySelector('.ant-select-selector')!);
        expect(await screen.findByText('Type to search HSN codes')).toBeInTheDocument();
    });
});
