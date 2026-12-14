import { render, screen } from '@testing-library/react';
import { describe, it, expect, vi } from 'vitest';

import UploadInfo from '../../../components/uploadPage/UploadInfo';
import { eSignSteps } from '../../../utils';

// FeatureCard has no test id of its own; render a lightweight stand-in that exposes one
vi.mock('../../../components/uploadPage/FeatureCard', () => ({
    default: ({ text, icon }: { text: string; icon: string }) => (
        <div data-testid="feature-card" data-icon={icon}>
            {text}
        </div>
    ),
}));

describe('UploadInfo Component', () => {
    it('renders the title correctly', () => {
        render(<UploadInfo />);
        expect(screen.getByText(/How do you eSign a Document\?/i)).toBeInTheDocument();
        expect(
            screen.getByText(/You can easily eSign a document using Peko\./i)
        ).toBeInTheDocument();
    });

    it('renders all eSign steps correctly', () => {
        render(<UploadInfo />);

        eSignSteps.forEach(step => {
            expect(screen.getByText(step.text)).toBeInTheDocument();
        });
    });

    it('renders the correct number of FeatureCard components', () => {
        render(<UploadInfo />);

        const featureCards = screen.getAllByTestId('feature-card');

        // One FeatureCard per eSign step, each with its step's icon
        expect(featureCards.length).toBe(eSignSteps.length);
        featureCards.forEach((card, index) => {
            expect(card).toHaveAttribute('data-icon', eSignSteps[index].icon);
        });
    });
});
