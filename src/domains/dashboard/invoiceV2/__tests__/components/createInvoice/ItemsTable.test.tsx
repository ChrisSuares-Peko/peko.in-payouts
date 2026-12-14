import { render, screen, fireEvent } from '@testing-library/react';
import { Formik } from 'formik';
import { describe, expect, it, vi } from 'vitest';

import ItemsTable from '../../../components/createInvoice/ItemsTable';

vi.mock('../../../utils/table_column/itemsTableColumns', () => ({
    getItemsTableColumns: () => [{ title: 'Name', dataIndex: 'name', key: 'name' }],
}));

// The catalog search hook talks to redux + the API; stub it with an idle state
vi.mock('../../../hooks/createInvoice/useInvoiceCatalogSearch', () => ({
    useInvoiceCatalogSearch: () => ({
        catalogItems: [],
        options: [],
        isLoading: false,
        setSearchText: vi.fn(),
        isModalOpen: false,
        isSubmitting: false,
        catalogFormik: {},
        handleOpenAddModal: vi.fn(),
        handleClose: vi.fn(),
        handleModalSubmit: vi.fn(),
    }),
}));

vi.mock('../../../components/catalog/CatalogFormModal', () => ({
    default: ({ open }: { open: boolean }) =>
        open ? <div data-testid="catalog-form-modal" /> : null,
}));

const initialValues = {
    items: [
        {
            name: 'Widget',
            hsn: '',
            quantity: '',
            unit: 'pcs',
            unitPrice: '',
            discount: '0',
            taxRate: '0',
        },
    ],
};

const getRows = () => document.querySelectorAll('.ant-table-tbody tr.ant-table-row');

describe('ItemsTable', () => {
    it('renders the Items heading and Add Item button', () => {
        render(
            <Formik initialValues={initialValues} onSubmit={() => {}}>
                <ItemsTable />
            </Formik>
        );

        expect(screen.getByText('Items')).toBeInTheDocument();
        expect(screen.getByRole('button', { name: /Add Item/i })).toBeInTheDocument();
        expect(screen.getByText('Widget')).toBeInTheDocument();
        expect(getRows()).toHaveLength(1);
    });

    it('adds a new blank item when Add Item is clicked', async () => {
        render(
            <Formik initialValues={initialValues} onSubmit={() => {}}>
                <ItemsTable />
            </Formik>
        );

        const btn = screen.getByRole('button', { name: /Add Item/i });
        fireEvent.click(btn);

        // A second (blank) row is appended
        await vi.waitFor(() => expect(getRows()).toHaveLength(2));
        expect(btn).toBeInTheDocument();
    });
});
