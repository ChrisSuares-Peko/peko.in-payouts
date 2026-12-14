import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import PolicyTab from '../../../components/seatSelection/PolicyTab';

describe('PolicyTab', () => {
    it('parses each policy segment into time, percentage and amount', () => {
        render(<PolicyTab cancellationPolicy="0:12:100;12:24:50;24:-1:10" />);

        expect(screen.getByText('Time')).toBeInTheDocument();
        expect(screen.getByText('Charge %')).toBeInTheDocument();
        expect(screen.getByText('Amount')).toBeInTheDocument();

        expect(screen.getByText('0–12 hrs before departure')).toBeInTheDocument();
        expect(screen.getByText('100%')).toBeInTheDocument();
        expect(screen.getByText('Non-refundable')).toBeInTheDocument();

        expect(screen.getByText('12–24 hrs before departure')).toBeInTheDocument();
        expect(screen.getByText('50%')).toBeInTheDocument();
        expect(screen.getByText('50% of fare')).toBeInTheDocument();

        expect(screen.getByText('24+ hrs before departure')).toBeInTheDocument();
        expect(screen.getByText('10% of fare')).toBeInTheDocument();
    });

    it('skips malformed segments', () => {
        render(<PolicyTab cancellationPolicy="0:12:100;bad;1:2;x:5:10;6:12:abc" />);

        expect(screen.getByText('0–12 hrs before departure')).toBeInTheDocument();
        expect(screen.getAllByText(/hrs before departure/)).toHaveLength(1);
    });

    it('shows the unavailable message when the policy is missing', () => {
        render(<PolicyTab />);

        expect(screen.getByText('Cancellation policy not available for this trip.')).toBeInTheDocument();
        expect(screen.queryByText('Charge %')).not.toBeInTheDocument();
    });

    it('shows the unavailable message when no segment is valid', () => {
        render(<PolicyTab cancellationPolicy="nonsense" />);

        expect(screen.getByText('Cancellation policy not available for this trip.')).toBeInTheDocument();
    });

    it('always shows the indicative-charges disclaimer', () => {
        render(<PolicyTab cancellationPolicy="0:12:100" />);

        expect(screen.getByText(/indicative and exact charges/)).toBeInTheDocument();
    });
});
