import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import FormRenderer from '../FormRenderer';
import { FormDefinition } from '../types';

const definition: FormDefinition = {
    fields: [
        {
            key: 'companyName',
            section: 'company',
            type: 'text',
            label: 'Company name',
            required: true,
            placeholder: 'Registered name',
        },
        {
            key: 'entity',
            section: 'company',
            type: 'select',
            label: 'Legal entity',
            options: [{ value: 'llp', label: 'LLP' }],
        },
        { key: 'since', section: 'company', type: 'date', label: 'Incorporated on' },
        { key: 'spend', section: 'company', type: 'amount', label: 'Monthly spend', span: 2 },
        {
            key: 'audited',
            section: 'company',
            type: 'radio',
            label: 'Audited',
            options: [
                { value: 'yes', label: 'Yes' },
                { value: 'no', label: 'No' },
            ],
        },
        {
            key: 'services',
            section: 'company',
            type: 'checkboxGroup',
            label: 'Services',
            options: [{ value: 'travel', label: 'Travel' }],
        },
        { key: 'email', section: 'signatory', type: 'email', label: 'Email' },
        { key: 'mobile', section: 'signatory', type: 'phone', label: 'Mobile' },
        {
            key: 'notes',
            section: 'signatory',
            type: 'textarea',
            label: 'Notes',
            placeholder: 'Anything else',
        },
        {
            key: 'consentTerms',
            section: 'consents',
            type: 'consent',
            label: 'I agree to the',
            required: true,
            link: { text: 'Peko Postpaid terms', hrefFrom: 'config.postpaidTermsUrl' },
            reviewValue: 'Agreed',
        },
    ],
    requiredDocuments: [
        {
            documentType: 'bankStatements',
            step: 'documents',
            label: 'Bank statements',
            description: 'Statements for {period}.',
            required: true,
            multiple: true,
            period: 'last6Months',
        },
        {
            documentType: 'boardResolution',
            step: 'signatory',
            label: 'Board resolution',
            required: true,
        },
    ],
    layout: {
        sections: [
            {
                key: 'company',
                step: 'business',
                title: 'Company',
                description: 'About the company',
            },
            { key: 'signatory', step: 'signatory', title: 'Authorised signatory' },
            { key: 'consents', step: 'signatory', title: 'Consents' },
        ],
        reviewGroups: [],
        uploadRules: { accept: ['.pdf', '.jpg'], maxSizeMb: 20 },
    },
};

const onContinue = vi.fn();

beforeEach(() => {
    vi.clearAllMocks();
});

describe('FormRenderer', () => {
    it('renders the business step from the definition', () => {
        render(<FormRenderer definition={definition} step="business" onContinue={onContinue} />);

        expect(screen.getByText('Company')).toBeInTheDocument();
        expect(screen.getByText('About the company')).toBeInTheDocument();
        expect(screen.getByPlaceholderText('Registered name')).toBeInTheDocument();
        expect(screen.getByText('Legal entity')).toBeInTheDocument();
        expect(screen.getByText('Incorporated on')).toBeInTheDocument();
        expect(screen.getByText('Monthly spend')).toBeInTheDocument();
        expect(screen.getByText('Audited')).toBeInTheDocument();
        expect(screen.getByText('Services')).toBeInTheDocument();
        expect(screen.queryByText('Email')).not.toBeInTheDocument();
    });

    it('validates only the current step on Continue', async () => {
        render(<FormRenderer definition={definition} step="business" onContinue={onContinue} />);

        fireEvent.click(screen.getByText('Continue'));

        expect(await screen.findByText('Company name is required')).toBeInTheDocument();
        expect(onContinue).not.toHaveBeenCalled();

        fireEvent.change(screen.getByPlaceholderText('Registered name'), {
            target: { value: 'Acme' },
        });
        fireEvent.click(screen.getByText('Continue'));

        await waitFor(() =>
            expect(onContinue).toHaveBeenCalledWith(
                expect.objectContaining({ companyName: 'Acme' })
            )
        );
    });

    it('lists the document slots with the period filled in', () => {
        render(<FormRenderer definition={definition} step="documents" />);

        expect(screen.getByText('Bank statements')).toBeInTheDocument();
        expect(screen.getByText(/Statements for \w+ to \w+ \d{4}\./)).toBeInTheDocument();
        expect(screen.getByText('Not uploaded')).toBeInTheDocument();
        expect(screen.getByText('Add files').closest('button')).toBeDisabled();
        expect(screen.queryByText('Board resolution')).not.toBeInTheDocument();
    });

    it('renders the signatory step with its fields, consent link and document', () => {
        render(<FormRenderer definition={definition} step="signatory" />);

        expect(screen.getByText('Email')).toBeInTheDocument();
        expect(screen.getByText('+91')).toBeInTheDocument();
        expect(screen.getByPlaceholderText('Anything else')).toBeInTheDocument();
        expect(screen.getByText('Peko Postpaid terms')).toBeInTheDocument();
        expect(screen.getByText('Board resolution')).toBeInTheDocument();
    });

    it('shows the answers on the review step with option labels and consent wording', () => {
        render(
            <FormRenderer
                definition={definition}
                step="review"
                initialValues={{
                    companyName: 'Acme',
                    entity: 'llp',
                    since: '2026-07-14',
                    spend: '1750',
                    audited: 'yes',
                    services: ['travel'],
                    email: '',
                    mobile: '',
                    notes: '',
                    consentTerms: true,
                }}
            />
        );

        expect(screen.getByText('Acme')).toBeInTheDocument();
        expect(screen.getByText('LLP')).toBeInTheDocument();
        expect(screen.getByText('14 Jul 2026')).toBeInTheDocument();
        expect(screen.getByText('₹ 1,750.00')).toBeInTheDocument();
        expect(screen.getByText('Agreed')).toBeInTheDocument();
        expect(screen.getAllByText('Not uploaded')).toHaveLength(2);
        expect(screen.getByText('Submit application')).toBeInTheDocument();
    });
});
