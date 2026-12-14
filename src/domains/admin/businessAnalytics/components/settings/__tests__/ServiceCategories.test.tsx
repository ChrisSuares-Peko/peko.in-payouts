import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

import { ServiceCategories as ServiceCategoryList } from '../../../types';
import ServiceCategories from '../ServiceCategories';

const data: ServiceCategoryList = {
    categories: ['Bills & utilities', 'Internal tool'],
    services: [
        {
            id: '46',
            name: 'Electricity Bill',
            accessKey: 'bbps_utility_electricity',
            isActive: true,
            category: 'Bills & utilities',
            displayName: 'Electricity Bill',
            showOnDashboard: true,
        },
        {
            id: '189',
            name: 'Mswipe PG',
            accessKey: 'mswipe_pg',
            isActive: true,
            category: null,
            displayName: null,
            showOnDashboard: null,
        },
        {
            id: '96',
            name: 'Test OTME',
            accessKey: 'bbps_telecom_otme',
            isActive: false,
            category: 'Internal tool',
            displayName: 'Test OTME',
            showOnDashboard: false,
        },
    ],
};

const rowOf = (accessKey: string) => screen.getByText(accessKey).closest('tr') as HTMLElement;

describe('ServiceCategories', { timeout: 20000 }, () => {
    it('lists every service and flags the ones that need a category', () => {
        render(<ServiceCategories data={data} canEdit onSave={vi.fn()} />);

        expect(
            screen.getByText(/3 services · 1 need a category · 1 on the dashboard/)
        ).toBeInTheDocument();
        expect(within(rowOf('mswipe_pg')).getByText('Needs a category')).toBeInTheDocument();
        expect(within(rowOf('bbps_utility_electricity')).getByText('Shown')).toBeInTheDocument();
        expect(within(rowOf('bbps_telecom_otme')).getByText('Hidden')).toBeInTheDocument();

        fireEvent.click(screen.getByText('Needs a category · 1'));

        expect(screen.getByText('mswipe_pg')).toBeInTheDocument();
        expect(screen.queryByText('bbps_utility_electricity')).toBeNull();
    });

    it('is read-only without update rights', () => {
        render(<ServiceCategories data={data} canEdit={false} onSave={vi.fn()} />);

        expect(
            screen.getByText(/view only: changes need update access to Settings/)
        ).toBeInTheDocument();
        expect(screen.queryByRole('button', { name: 'Set category' })).toBeNull();
        expect(screen.queryByRole('button', { name: 'Edit' })).toBeNull();
    });

    it('saves a category for a service that has none, starting from its own name and shown', async () => {
        const onSave = vi.fn().mockResolvedValue(true);
        render(<ServiceCategories data={data} canEdit onSave={onSave} />);

        fireEvent.click(within(rowOf('mswipe_pg')).getByRole('button', { name: 'Set category' }));
        expect(screen.getByText('Dashboard category · Mswipe PG')).toBeInTheDocument();
        expect(screen.getByDisplayValue('Mswipe PG')).toBeInTheDocument();

        fireEvent.mouseDown(screen.getByRole('combobox'));
        fireEvent.click(
            await screen.findByText('Internal tool', {
                selector: '.ant-select-item-option-content',
            })
        );
        fireEvent.click(screen.getByRole('button', { name: 'Save' }));

        await waitFor(() =>
            expect(onSave).toHaveBeenCalledWith('189', {
                category: 'Internal tool',
                displayName: 'Mswipe PG',
                showOnDashboard: true,
            })
        );
    });
});
