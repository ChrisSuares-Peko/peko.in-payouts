import { ReactNode } from 'react';

import { act, renderHook } from '@testing-library/react';
import { MemoryRouter, useLocation, useNavigate } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { useExitFeedback } from '../../components/feedback/useExitFeedback';

const incorporated = (overrides: Record<string, unknown> = {}) =>
    ({
        applicationId: 'APP-1',
        entityType: 'opc',
        srn: 'SRN-1',
        engagement: { eid: 'E-9', rm: 'Priya', rm_role: 'Company Secretary' },
        ...overrides,
    }) as any;

const setup = (status: any) => {
    const wrapper = ({ children }: { children: ReactNode }) => (
        <MemoryRouter initialEntries={['/tracking']}>{children}</MemoryRouter>
    );
    return renderHook(
        () => ({ ...useExitFeedback(status), navigate: useNavigate(), path: useLocation().pathname }),
        { wrapper }
    );
};

describe('useExitFeedback', () => {
    beforeEach(() => vi.useFakeTimers());
    afterEach(() => vi.useRealTimers());

    it('derives the modal copy from the status', () => {
        const { result } = setup(incorporated());

        expect(result.current).toMatchObject({
            open: false,
            rmName: 'Priya',
            rmRole: 'Company Secretary',
            serviceName: 'One Person Company (OPC) Registration',
            applicationId: 'APP-1',
            engagementId: 'E-9',
        });
    });

    it('falls back to generic copy when the RM is unassigned or the status is missing', () => {
        const { result } = setup(incorporated({ entityType: 'unknown', engagement: { eid: 'E', rm: 'Unassigned' } }));
        expect(result.current.rmName).toBe('your Relationship Manager');
        expect(result.current.rmRole).toBe('Relationship Manager');
        expect(result.current.serviceName).toBe('your registration');

        const { result: empty } = setup(null);
        expect(empty.current).toMatchObject({ applicationId: '', engagementId: '', open: false });
    });

    it('holds an in-app navigation and opens the feedback modal once incorporated', () => {
        const { result } = setup(incorporated());

        act(() => result.current.navigate('/my-applications'));

        expect(result.current.open).toBe(true);
        expect(result.current.path).toBe('/tracking');
    });

    it('completes the held navigation after Skip, and does not ask again', () => {
        const { result } = setup(incorporated());

        act(() => result.current.navigate('/my-applications'));
        act(() => result.current.onSkip());
        act(() => vi.runAllTimers());

        expect(result.current.open).toBe(false);
        expect(result.current.path).toBe('/my-applications');

        act(() => result.current.navigate('/tracking'));
        expect(result.current.open).toBe(false);
        expect(result.current.path).toBe('/tracking');
    });

    it('completes the held navigation after the feedback is submitted', () => {
        const { result } = setup(incorporated());

        act(() => result.current.navigate('/home'));
        act(() => result.current.onSubmitted());
        act(() => vi.runAllTimers());

        expect(result.current.path).toBe('/home');
    });

    it('drops the held navigation on Cancel', () => {
        const { result } = setup(incorporated());

        act(() => result.current.navigate('/home'));
        act(() => result.current.onCancel());
        act(() => vi.runAllTimers());

        expect(result.current.open).toBe(false);
        expect(result.current.path).toBe('/tracking');
    });

    it.each([
        ['there is no SRN yet', { srn: undefined }],
        ['there is no engagement id', { engagement: { rm: 'Priya' } }],
        ['feedback was already given', { feedbackGiven: true }],
    ])('lets navigation through when %s', (_label, overrides) => {
        const { result } = setup(incorporated(overrides));

        act(() => result.current.navigate('/home'));

        expect(result.current.open).toBe(false);
        expect(result.current.path).toBe('/home');
    });

    it('opens the modal on browser Back while armed', () => {
        const { result } = setup(incorporated());

        act(() => {
            window.dispatchEvent(new PopStateEvent('popstate'));
        });

        expect(result.current.open).toBe(true);
    });
});
