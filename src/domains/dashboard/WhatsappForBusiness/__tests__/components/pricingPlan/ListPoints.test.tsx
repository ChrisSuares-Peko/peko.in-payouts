import React from 'react';

import { render, screen } from '@testing-library/react';
import { describe, test, expect } from 'vitest';

import ListPoints from '../../../components/pricingPlan/ListPoints';

describe('ListPoints Component', () => {
    // Ticks are antd <CheckOutlined /> icons (rendered as span[aria-label="check"]).
    test('renders items with ticks', () => {
        const itemsWithTicks = ['Item 1', 'Item 2', 'Item 3'];
        render(<ListPoints itemsWithTicks={itemsWithTicks} />);

        itemsWithTicks.forEach(item => {
            expect(screen.getByText(item)).toBeInTheDocument();
        });
        expect(screen.getAllByRole('img', { name: 'check' })).toHaveLength(itemsWithTicks.length);
    });

    test('renders items without ticks', () => {
        const itemsWithoutTicks = ['Item A', 'Item B'];
        render(<ListPoints itemsWithTicks={[]} itemsWithoutTicks={itemsWithoutTicks} />);

        itemsWithoutTicks.forEach(item => {
            expect(screen.getByText(item)).toBeInTheDocument();
        });
        expect(screen.queryByRole('img', { name: 'check' })).not.toBeInTheDocument();
    });

    test('renders divider when itemsWithoutTicks is present', () => {
        const { container } = render(
            <ListPoints itemsWithTicks={['Item 1']} itemsWithoutTicks={['Item A']} />
        );

        expect(container.querySelector('.ant-divider')).toBeInTheDocument();
    });

    test('does not render divider when itemsWithoutTicks is empty', () => {
        const { container } = render(<ListPoints itemsWithTicks={['Item 1']} />);

        expect(container.querySelector('.ant-divider')).not.toBeInTheDocument();
    });
});
