import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { Form } from 'antd';
import { Formik } from 'formik';
import { MemoryRouter } from 'react-router-dom';
import { describe, expect, it, vi } from 'vitest';

import { FormDefinition } from '@components/molecular/postpaidForm/types';

import DocumentsEditor from '../../../../component/postpaid/forms/DocumentsEditor';
import FormPreview from '../../../../component/postpaid/forms/FormPreview';
import QuestionsEditor from '../../../../component/postpaid/forms/QuestionsEditor';
import ReviewGroupsEditor from '../../../../component/postpaid/forms/ReviewGroupsEditor';
import { UsageByField } from '../../../../hooks/postpaid/useFormUsage';

const definition: FormDefinition = {
    fields: [
        {
            key: 'companyName',
            section: 'company',
            type: 'text',
            label: 'Company name',
            required: true,
        },
        {
            key: 'entity',
            section: 'company',
            type: 'select',
            label: 'Entity',
            options: [{ value: 'llp', label: 'LLP' }],
        },
    ],
    requiredDocuments: [
        { documentType: 'pan', step: 'documents', label: 'Company PAN', required: true },
    ],
    layout: {
        sections: [{ key: 'company', step: 'business', title: 'Company' }],
        reviewGroups: [],
        uploadRules: { accept: ['.pdf'], maxSizeMb: 20 },
    },
};

const Harness = ({
    children,
    onSubmit = vi.fn(),
}: {
    children: React.ReactNode;
    onSubmit?: (values: FormDefinition) => void;
}) => (
    <MemoryRouter>
        <Formik initialValues={definition} onSubmit={onSubmit}>
            {({ handleSubmit }) => (
                <Form component={false} layout="vertical">
                    {children}
                    <button type="button" onClick={() => handleSubmit()}>
                        submit harness
                    </button>
                </Form>
            )}
        </Formik>
    </MemoryRouter>
);

const noUsage: UsageByField = new Map();

const confirmDelete = async () => {
    const popover = await screen.findByRole('tooltip');
    fireEvent.click(within(popover).getByText('Delete'));
};

describe('QuestionsEditor', () => {
    it('groups the questions by section with type and required pills', () => {
        render(
            <Harness>
                <QuestionsEditor usage={noUsage} isDisabled={false} />
            </Harness>
        );

        expect(screen.getByDisplayValue('Company')).toBeInTheDocument();
        expect(screen.getByText('2 questions')).toBeInTheDocument();
        expect(screen.getByText('Company name')).toBeInTheDocument();
        expect(screen.getByText('Entity')).toBeInTheDocument();
        expect(screen.getByText('Dropdown')).toBeInTheDocument();
        expect(screen.getByText('Required')).toBeInTheDocument();
        expect(screen.getByText('Optional')).toBeInTheDocument();
        expect(screen.getAllByLabelText('Drag to reorder')).toHaveLength(3);
    });

    it('marks scored questions and warns about the rule engine when editing one', async () => {
        const usage: UsageByField = new Map([
            [
                'companyName',
                [{ id: '3', name: 'MSME v2', version: 2, status: 'active', isDefault: true }],
            ],
        ]);
        render(
            <Harness>
                <QuestionsEditor usage={usage} isDisabled={false} />
            </Harness>
        );

        expect(screen.getByText('Scored')).toBeInTheDocument();
        fireEvent.click(screen.getByLabelText('Edit Company name'));
        expect(
            await screen.findByText('The MSME v2 rule engine scores this answer')
        ).toBeInTheDocument();
        expect(screen.getByText('Open scorecard').closest('a')).toHaveAttribute(
            'href',
            '/system-user/postpaid/rule-engines/3'
        );
    });

    it('adds a question inline with a key derived from the label', async () => {
        const onSubmit = vi.fn();
        render(
            <Harness onSubmit={onSubmit}>
                <QuestionsEditor usage={noUsage} isDisabled={false} />
            </Harness>
        );

        fireEvent.click(screen.getByText('Add question'));
        fireEvent.change(await screen.findByPlaceholderText('Registered company name'), {
            target: { value: 'GSTIN' },
        });
        fireEvent.click(screen.getAllByText('Add question')[1]);

        expect(await screen.findByText('GSTIN')).toBeInTheDocument();
        fireEvent.click(screen.getByText('submit harness'));
        await waitFor(() => expect(onSubmit).toHaveBeenCalled());
        expect(onSubmit.mock.calls[0][0].fields.map((field: { key: string }) => field.key)).toEqual(
            ['companyName', 'entity', 'gstin']
        );
        expect(onSubmit.mock.calls[0][0].fields[2]).toMatchObject({
            section: 'company',
            type: 'text',
            required: true,
        });
    });

    it('asks before deleting a question and a section', async () => {
        render(
            <Harness>
                <QuestionsEditor usage={noUsage} isDisabled={false} />
            </Harness>
        );

        fireEvent.click(screen.getByLabelText('Remove Company name'));
        expect(
            await screen.findByText('Delete Company name? This can’t be undone.')
        ).toBeInTheDocument();
        await confirmDelete();
        await waitFor(() => expect(screen.queryByText('Company name')).not.toBeInTheDocument());
        expect(screen.getByText('1 question')).toBeInTheDocument();

        fireEvent.click(screen.getByLabelText('Remove section Company'));
        expect(
            await screen.findByText(
                'Delete Company? Its 1 question is deleted too. This can’t be undone.'
            )
        ).toBeInTheDocument();
        await confirmDelete();
        await waitFor(() =>
            expect(
                screen.getByText('No sections yet. Add one before adding questions.')
            ).toBeInTheDocument()
        );
    });

    it('adds a section with a generated key', () => {
        render(
            <Harness>
                <QuestionsEditor usage={noUsage} isDisabled={false} />
            </Harness>
        );

        fireEvent.click(screen.getByText('Add section'));
        expect(screen.getByDisplayValue('Section 2')).toBeInTheDocument();
        expect(screen.getByText('No questions in this section yet.')).toBeInTheDocument();
    });
});

describe('DocumentsEditor and ReviewGroupsEditor', () => {
    it('shows the document slot, adds a review group row and confirms deletes', async () => {
        render(
            <Harness>
                <DocumentsEditor isDisabled={false} />
                <ReviewGroupsEditor isDisabled={false} />
            </Harness>
        );

        expect(screen.getByText('Company PAN')).toBeInTheDocument();
        fireEvent.click(screen.getByText('Add document'));
        expect(screen.getAllByText('New document slot')).toHaveLength(1);

        fireEvent.click(screen.getByText('Add group'));
        expect(screen.getByPlaceholderText('{addressLine}, {city} {pinCode}')).toBeInTheDocument();

        fireEvent.click(screen.getByLabelText('Remove group'));
        expect(
            await screen.findByText('Delete this group? This can’t be undone.')
        ).toBeInTheDocument();
        await confirmDelete();
        await waitFor(() =>
            expect(
                screen.queryByPlaceholderText('{addressLine}, {city} {pinCode}')
            ).not.toBeInTheDocument()
        );
    });
});

describe('FormPreview', () => {
    it('renders the corporate view of the draft and switches steps', () => {
        render(
            <Harness>
                <FormPreview />
            </Harness>
        );

        expect(screen.getByText('As corporates see it')).toBeInTheDocument();
        expect(screen.getByText('Company name')).toBeInTheDocument();
        expect(screen.getByText('Continue')).toBeInTheDocument();

        fireEvent.click(screen.getByText('Documents'));
        expect(screen.getByText('Company PAN')).toBeInTheDocument();
        expect(screen.getByText('Not uploaded')).toBeInTheDocument();
    });
});
