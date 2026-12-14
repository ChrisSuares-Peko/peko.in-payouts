import { render, screen } from '@testing-library/react';
import { Formik } from 'formik';
import { describe, expect, it } from 'vitest';

import SummarySection from '../../../components/createInvoice/SummarySection';

const defaultValues = {
    buyer: { state: 'Karnataka' },
    invoice: { type: 'DOMESTIC' as const },
    items: [{ quantity: 1, unitPrice: 100, discount: 0, taxRate: '18' }],
    additional: { shippingCost: '0', amountPaid: null, paymentMode: '' },
};

const wrap = (values: any = defaultValues, businessState = 'Karnataka') => (
    <Formik initialValues={values} onSubmit={() => {}}>
        <SummarySection businessState={businessState} />
    </Formik>
);

describe('SummarySection', () => {
    it('shows CGST + SGST when buyer state matches business state', () => {
        render(wrap());
        expect(screen.getByText('CGST')).toBeInTheDocument();
        expect(screen.getByText('SGST')).toBeInTheDocument();
        expect(screen.queryByText('IGST')).not.toBeInTheDocument();
    });

    it('shows IGST when buyer state differs from business state', () => {
        render(wrap({ ...defaultValues, buyer: { state: 'Maharashtra' } }));
        expect(screen.getByText('IGST')).toBeInTheDocument();
        expect(screen.queryByText('CGST')).not.toBeInTheDocument();
    });

    it('shows no GST rows when invoice is international', () => {
        render(
            wrap({ ...defaultValues, invoice: { type: 'INTERNATIONAL' as const } }, 'Karnataka')
        );
        // International invoices go straight from Taxable Value to Total — no GST breakdown
        expect(screen.getByText('Taxable Value')).toBeInTheDocument();
        expect(screen.getByText('Total Amount')).toBeInTheDocument();
        expect(screen.queryByText('CGST')).not.toBeInTheDocument();
        expect(screen.queryByText('SGST')).not.toBeInTheDocument();
        expect(screen.queryByText('IGST')).not.toBeInTheDocument();
        // Tax-on-shipping is a GST option and is hidden for international invoices
        expect(screen.queryByText('Tax on shipping')).not.toBeInTheDocument();
    });
});
