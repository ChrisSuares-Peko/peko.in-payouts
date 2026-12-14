import { fireEvent, render, screen, within } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import KybDetailsSection from '../../../component/paymentLinksKyb/KybDetailsSection';
import { APPLICATION_DETAILS } from '../../fixtures/paymentLinksKyb';

const openStep = (title: string) => fireEvent.click(screen.getByText(title));
const panelOf = (title: string) =>
    screen.getByText(title).closest('.ant-collapse-item') as HTMLElement;

describe('KybDetailsSection', () => {
    it('lists every step of the form, closed until the admin opens one', () => {
        render(<KybDetailsSection sections={APPLICATION_DETAILS} />);

        const region = screen.getByRole('region', { name: 'Onboarding form' });
        expect(within(region).getByText('Basic Information')).toBeInTheDocument();
        expect(within(region).getByText('Business Details')).toBeInTheDocument();
        expect(within(region).getByText('Bank Details')).toBeInTheDocument();
        expect(screen.queryByText('Acme Traders')).not.toBeInTheDocument();
    });

    it('shows the answers of a step once it is opened, with N/A for the ones left blank', () => {
        render(<KybDetailsSection sections={APPLICATION_DETAILS} />);

        openStep('Basic Information');

        const panel = panelOf('Basic Information');
        expect(within(panel).getByText('Merchant Name')).toBeInTheDocument();
        expect(within(panel).getByText('Acme Traders')).toBeInTheDocument();
        expect(within(panel).getByText('Entity Type')).toBeInTheDocument();
        expect(within(panel).getByText('Private Limited')).toBeInTheDocument();
        expect(within(panel).getByText('Website URL')).toBeInTheDocument();
        expect(within(panel).getByText('N/A')).toBeInTheDocument();
    });

    it('keeps the answers of a step under their group headings', () => {
        render(<KybDetailsSection sections={APPLICATION_DETAILS} />);

        openStep('Business Details');

        const panel = panelOf('Business Details');
        expect(within(panel).getByText('Business Profile')).toBeInTheDocument();
        expect(within(panel).getByText('ABCDE1234F')).toBeInTheDocument();
        expect(within(panel).getByText('April 15, 2020')).toBeInTheDocument();
        expect(within(panel).getByText('Fee Structure')).toBeInTheDocument();
        expect(within(panel).getByText('Prepaid')).toBeInTheDocument();
    });

    it('marks a step the corporate has not filled in', () => {
        render(<KybDetailsSection sections={APPLICATION_DETAILS} />);

        expect(within(panelOf('Bank Details')).getByText('Not filled in')).toBeInTheDocument();
        expect(within(panelOf('Basic Information')).queryByText('Not filled in')).toBeNull();

        openStep('Bank Details');

        expect(
            screen.getByText('The corporate has not filled in this step yet.')
        ).toBeInTheDocument();
        expect(screen.queryByText('Bank Account Number')).not.toBeInTheDocument();
    });
});
