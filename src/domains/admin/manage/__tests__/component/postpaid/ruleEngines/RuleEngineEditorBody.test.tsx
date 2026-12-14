import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { Form } from 'antd';
import { Formik } from 'formik';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { config, fields } from './ruleEngineFixtures';
import RuleEngineEditorBody from '../../../../component/postpaid/ruleEngines/RuleEngineEditorBody';
import postpaidRuleEngineSchema from '../../../../schema/postpaid/postpaidRuleEngineSchema';
import { RuleEngineSection } from '../../../../types/postpaid/ruleEngines';
import { toRuleEngineFormValues } from '../../../../utils/postpaid/ruleEngineForm';

const onSave = vi.fn();

const renderBody = (section: RuleEngineSection = 'scorecard', isLocked = false) =>
    render(
        <Formik
            initialValues={toRuleEngineFormValues(config)}
            validationSchema={postpaidRuleEngineSchema}
            onSubmit={onSave}
        >
            <Form component={false} layout="vertical">
                <RuleEngineEditorBody
                    section={section}
                    fields={fields}
                    isLocked={isLocked}
                    isSaving={false}
                />
            </Form>
        </Formik>
    );

beforeEach(() => {
    vi.clearAllMocks();
});

describe('RuleEngineEditorBody', () => {
    it('shows the scorecard items with their share of the points and the worth of each answer', () => {
        renderBody();

        expect(
            screen.getByText('1 active item shares 100 points, so each is worth up to 100.')
        ).toBeInTheDocument();
        expect(screen.getByDisplayValue('Legal entity')).toBeInTheDocument();
        expect(screen.getByText('up to 100 points')).toBeInTheDocument();
        expect(screen.getByText('Private Limited Company')).toBeInTheDocument();
        expect(screen.getByDisplayValue('10')).toBeInTheDocument();
        expect(screen.getByDisplayValue('8')).toBeInTheDocument();
        expect(screen.getByText('100.00')).toBeInTheDocument();
        expect(screen.getByText('80.00')).toBeInTheDocument();
        expect(screen.getByText('Add answer')).toBeInTheDocument();
        expect(screen.getByText('Saved draft')).toBeInTheDocument();
    });

    it('adds an item, opens it alone and saves the values', async () => {
        renderBody();

        fireEvent.click(screen.getByText('Add item'));
        expect(
            screen.getByText('2 active items share 100 points, so each is worth up to 50.')
        ).toBeInTheDocument();
        expect(screen.getAllByPlaceholderText('For example: Annual net profit')).toHaveLength(1);

        fireEvent.change(screen.getByPlaceholderText('For example: Annual net profit'), {
            target: { value: 'Annual net profit' },
        });
        fireEvent.mouseDown(screen.getByText('Pick a form field'));
        fireEvent.click(await screen.findByText('Annual net profit · Number'));
        expect(await screen.findByText('Between compares the number entered.')).toBeInTheDocument();
        fireEvent.mouseDown(screen.getByText('Equals'));
        fireEvent.click((await screen.findAllByText('Between'))[0]);
        fireEvent.change(await screen.findByPlaceholderText('At least'), {
            target: { value: '100000' },
        });
        fireEvent.change(screen.getByPlaceholderText('Points'), { target: { value: '10' } });

        expect(screen.getByText('Unsaved changes')).toBeInTheDocument();
        fireEvent.click(screen.getByText('Save draft'));

        await waitFor(() => expect(onSave).toHaveBeenCalledTimes(1));
        expect(onSave.mock.calls[0][0].scorecard[1]).toMatchObject({
            label: 'Annual net profit',
            fieldKey: 'annualNetProfit',
            fieldType: 'number',
            active: true,
            levels: [{ op: 'between', min: '100000', max: '', points: '10' }],
        });
    }, 15000);

    it('collapses an item to its summary and asks before deleting it', async () => {
        renderBody();

        fireEvent.click(screen.getByLabelText('Collapse item 1'));
        expect(screen.getByText('Legal entity type · Dropdown · 2 answers')).toBeInTheDocument();
        expect(screen.queryByDisplayValue('Legal entity')).not.toBeInTheDocument();

        fireEvent.click(screen.getByLabelText('Remove item 1'));
        expect(
            await screen.findByText('Delete Legal entity? This can’t be undone.')
        ).toBeInTheDocument();
    });

    it('blocks the save and names the section when an item has no field', async () => {
        renderBody();

        fireEvent.click(screen.getByText('Add item'));
        fireEvent.click(screen.getByText('Save draft'));

        expect(await screen.findByText('Fix the errors in: Scorecard')).toBeInTheDocument();
        expect(onSave).not.toHaveBeenCalled();
    });

    it('shows the rules and the guardrails, and disables everything while locked', () => {
        const { unmount } = renderBody('rules');
        expect(screen.getByDisplayValue('Younger than six months')).toBeInTheDocument();
        unmount();

        const second = renderBody('guardrails');
        expect(screen.getByDisplayValue('500000')).toBeInTheDocument();
        second.unmount();

        renderBody('tiers', true);
        expect(screen.getByDisplayValue('Starter')).toBeDisabled();
        expect(screen.getByText('Save draft').closest('button')).toBeDisabled();
    });
});
