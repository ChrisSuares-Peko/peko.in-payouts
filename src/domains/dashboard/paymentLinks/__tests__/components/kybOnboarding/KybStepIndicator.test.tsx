import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import KybStepIndicator from '../../../components/kybOnboarding/KybStepIndicator';

const STEPS = [
    { key: 'basicInformation', label: 'Basic Information' },
    { key: 'businessDetails', label: 'Business Details' },
    { key: 'documents', label: 'Documents Upload' },
];

const stepOf = (label: string) => screen.getByText(label).parentElement as HTMLElement;
const iconColourOf = (label: string) =>
    (stepOf(label).querySelector('.anticon') as HTMLElement).style.color;

describe('KybStepIndicator', () => {
    it('marks only the current step as current', () => {
        render(<KybStepIndicator steps={STEPS} current={1} />);

        expect(stepOf('Business Details')).toHaveAttribute('aria-current', 'step');
        expect(stepOf('Basic Information')).not.toHaveAttribute('aria-current');
        expect(stepOf('Documents Upload')).not.toHaveAttribute('aria-current');
    });

    it('ticks off the steps already done and greys out the ones ahead', () => {
        render(<KybStepIndicator steps={STEPS} current={1} />);

        expect(iconColourOf('Basic Information')).toBe('rgb(18, 183, 106)');
        expect(iconColourOf('Documents Upload')).toBe('rgb(152, 162, 179)');
    });

    it('ticks off every step before the last one when the last is current', () => {
        render(<KybStepIndicator steps={STEPS} current={2} />);

        expect(stepOf('Documents Upload')).toHaveAttribute('aria-current', 'step');
        expect(iconColourOf('Basic Information')).toBe('rgb(18, 183, 106)');
        expect(iconColourOf('Business Details')).toBe('rgb(18, 183, 106)');
    });
});
