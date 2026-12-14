import { render, screen, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import CalculateCost from '../../../components/return/CalculateCost';

const { state } = vi.hoisted(() => ({ state: { current: {} as any } }));

vi.mock('@src/hooks/store', () => ({
    useAppSelector: (sel: any) => sel(state.current),
    useAppDispatch: () => vi.fn(),
}));

vi.mock('@src/hooks/useScreenSize', () => ({ default: () => ({ xs: false, sm: true }) }));

const setDetails = (details: Record<string, any>) => {
    state.current = { reducer: { logisticsV3: { shipmentDetails: details } } };
};

const validDetails = {
    originPostCode: '110001',
    destinationPostCode: '560001',
    weight: '1.5',
    length: '10',
    width: '12',
    height: '8',
};

describe('return/CalculateCost', () => {
    afterEach(() => vi.clearAllMocks());

    it('renders the return shipment fields prefilled from the store and read-only', () => {
        setDetails(validDetails);
        render(<CalculateCost handleCalculateRate={vi.fn()} />);
        expect(screen.getByText('Return shipment')).toBeInTheDocument();
        const origin = screen.getByPlaceholderText('Origin PIN Code');
        const dest = screen.getByPlaceholderText('Destination PIN Code');
        expect(origin).toHaveValue('110001');
        expect(dest).toHaveValue('560001');
        expect(origin).toBeDisabled();
        expect(dest).toBeDisabled();
        expect(document.getElementById('weight')).toBeDisabled();
        expect(document.getElementById('weight')).toHaveValue('1.50');
        expect(document.getElementById('length')).toHaveValue('10.00');
    });

    it('auto-submits on mount and requests return rates with numeric dimensions and isReturn=true', async () => {
        setDetails(validDetails);
        const handleCalculateRate = vi.fn().mockResolvedValue([]);
        render(<CalculateCost handleCalculateRate={handleCalculateRate} />);
        await waitFor(() => expect(handleCalculateRate).toHaveBeenCalledTimes(1));
        expect(handleCalculateRate).toHaveBeenCalledWith({
            originPostCode: '110001',
            destinationPostCode: '560001',
            weight: 1.5,
            length: 10,
            width: 12,
            height: 8,
            isReturn: true,
        });
    });

    it('does not request rates when the stored return details are invalid', async () => {
        setDetails({ originPostCode: '', destinationPostCode: '', weight: 0, length: 0, width: 0, height: 0 });
        const handleCalculateRate = vi.fn();
        render(<CalculateCost handleCalculateRate={handleCalculateRate} />);
        await new Promise(r => setTimeout(r, 50));
        expect(handleCalculateRate).not.toHaveBeenCalled();
    });
});
