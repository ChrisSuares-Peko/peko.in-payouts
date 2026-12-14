import { act, renderHook } from '@testing-library/react';
import { Modal } from 'antd';
import { useFormikContext } from 'formik';
import { beforeEach, describe, expect, it, Mock, vi } from 'vitest';

import { submitGovernmentServiceApplicationApi } from '../../apis';
import { generateStartupIndiaProfileApi } from '../../apis/startupIndia';
import { StartupIndiaApplicationData } from '../../hooks/useStartupIndiaApplicationData';
import useStartupIndiaGenerate from '../../hooks/useStartupIndiaGenerate';
import { Service } from '../../types';
import { StartupIndiaFormValues } from '../../types/startupIndia';
import { EMPTY_STARTUP_INDIA_VALUES } from '../../utils/startupIndiaForm';

vi.mock('formik', () => ({ useFormikContext: vi.fn() }));

vi.mock('antd', () => ({ Modal: { confirm: vi.fn() } }));

vi.mock('../../apis', () => ({
    submitGovernmentServiceApplicationApi: vi.fn(),
}));

vi.mock('../../apis/startupIndia', () => ({
    generateStartupIndiaProfileApi: vi.fn(),
}));

const form1: StartupIndiaFormValues = {
    ...EMPTY_STARTUP_INDIA_VALUES,
    industry: 'Analytics',
    sector: 'Data Science',
    categories: ['SaaS'],
    websiteLink: 'acme.com',
    aboutCompany: 'We build',
};

const narratives = { whoWeAre: 'a', problemStatement: 'b', solution: 'c', uniqueness: 'd', revenueGrowth: 'e' };

const setValues = vi.fn();
const validateForm = vi.fn();
const onContinue = vi.fn();

const makeData = (overrides: Partial<StartupIndiaApplicationData> = {}) =>
    ({
        userId: 1,
        role: 'corporate',
        businessName: 'Acme Pvt Ltd',
        selectedService: { accessKey: 'govt_startup_india' } as Service,
        applicationRowId: 7,
        savedDraftCount: 0,
        setCurrentStep: vi.fn(),
        ...overrides,
    }) as unknown as StartupIndiaApplicationData;

const setup = (data = makeData(), values: StartupIndiaFormValues = form1) => {
    (useFormikContext as Mock).mockReturnValue({ values, setValues, validateForm });
    return renderHook(() => useStartupIndiaGenerate(data, onContinue));
};

describe('useStartupIndiaGenerate', () => {
    beforeEach(() => {
        vi.clearAllMocks();
        validateForm.mockResolvedValue({});
        onContinue.mockResolvedValue(undefined);
        (generateStartupIndiaProfileApi as Mock).mockResolvedValue(narratives);
        (submitGovernmentServiceApplicationApi as Mock).mockResolvedValue({});
    });

    describe('continueFromForm1', () => {
        it('drafts Form 2 from the Form 1 facts when the narratives are empty', async () => {
            const data = makeData({ savedDraftCount: 1 });
            const { result } = setup(data);

            await act(() => result.current.continueFromForm1());

            expect(generateStartupIndiaProfileApi).toHaveBeenCalledWith(1, 'corporate', {
                businessName: 'Acme Pvt Ltd',
                industry: 'Analytics',
                sector: 'Data Science',
                categories: ['SaaS'],
                website: 'acme.com',
                about: 'We build',
            });
            expect(setValues).toHaveBeenCalledWith({ ...form1, ...narratives }, false);
            expect(submitGovernmentServiceApplicationApi).toHaveBeenCalledWith({
                userId: 1,
                userType: 'corporate',
                accessKey: 'govt_startup_india',
                applicationId: 7,
                formData: { startupIndiaForm: { ...form1, ...narratives }, currentStep: 1, startupIndiaDrafts: 2 },
            });
            expect(data.setCurrentStep).toHaveBeenCalledWith(1);
            expect(onContinue).not.toHaveBeenCalled();
            expect(result.current.isDrafted).toBe(true);
            expect(result.current.isGenerating).toBe(false);
            expect(result.current.regenerationsLeft).toBe(1);
        });

        it('skips the save but still drafts when there is no application row', async () => {
            const data = makeData({ applicationRowId: null });
            const { result } = setup(data);

            await act(() => result.current.continueFromForm1());

            expect(submitGovernmentServiceApplicationApi).not.toHaveBeenCalled();
            expect(data.setCurrentStep).toHaveBeenCalledWith(1);
        });

        it.each([
            ['a narrative is already written', makeData(), { ...form1, solution: 'mine' }, {}],
            ['the draft limit is used up', makeData({ savedDraftCount: 3 }), form1, {}],
            ['Form 1 is invalid', makeData(), form1, { stage: 'Required' }],
        ])('runs the normal Continue when %s', async (_, data, values, errors) => {
            validateForm.mockResolvedValue(errors);
            const { result } = setup(data, values);

            await act(() => result.current.continueFromForm1());

            expect(generateStartupIndiaProfileApi).not.toHaveBeenCalled();
            expect(onContinue).toHaveBeenCalled();
        });

        it('treats whitespace-only narratives as empty', async () => {
            const { result } = setup(makeData(), { ...form1, whoWeAre: '   ' });

            await act(() => result.current.continueFromForm1());

            expect(generateStartupIndiaProfileApi).toHaveBeenCalled();
        });

        it('falls back to the normal Continue when drafting fails', async () => {
            (generateStartupIndiaProfileApi as Mock).mockResolvedValue(null);
            const data = makeData();
            const { result } = setup(data);

            await act(() => result.current.continueFromForm1());

            expect(setValues).not.toHaveBeenCalled();
            expect(onContinue).toHaveBeenCalled();
            expect(result.current.isDrafted).toBe(false);
        });
    });

    describe('regenerate', () => {
        const written = { ...form1, ...narratives };

        it('asks for confirmation and drafts on OK', async () => {
            const { result } = setup(makeData({ savedDraftCount: 1 }), written);

            await act(() => result.current.regenerate());

            expect(Modal.confirm).toHaveBeenCalledWith(expect.objectContaining({ title: 'Regenerate Form 2?', okText: 'Regenerate' }));
            const { onOk } = (Modal.confirm as Mock).mock.calls[0][0];
            await act(() => onOk());
            expect(generateStartupIndiaProfileApi).toHaveBeenCalled();
        });

        it('runs the normal Continue instead when Form 1 is invalid', async () => {
            validateForm.mockResolvedValue({ stage: 'Required' });
            const { result } = setup(makeData(), written);

            await act(() => result.current.regenerate());

            expect(Modal.confirm).not.toHaveBeenCalled();
            expect(onContinue).toHaveBeenCalled();
        });
    });

    describe('limit flags', () => {
        it('offers regeneration only once Form 2 has text and drafts remain', () => {
            expect(setup(makeData({ savedDraftCount: 1 })).result.current.canRegenerate).toBe(false);
            const { result } = setup(makeData({ savedDraftCount: 1 }), { ...form1, ...narratives });
            expect(result.current.canRegenerate).toBe(true);
            expect(result.current.regenerationsLeft).toBe(2);
            expect(result.current.isRegenerateLimitReached).toBe(false);
        });

        it('reports the limit once all drafts are used', () => {
            const { result } = setup(makeData({ savedDraftCount: 3 }), { ...form1, ...narratives });
            expect(result.current.canRegenerate).toBe(false);
            expect(result.current.isRegenerateLimitReached).toBe(true);
            expect(result.current.regenerationsLeft).toBe(0);
        });

        it('never reports a negative number of regenerations', () => {
            expect(setup(makeData({ savedDraftCount: 5 })).result.current.regenerationsLeft).toBe(0);
        });

        it('does not report the limit for hand-written Form 2 with no drafts used', () => {
            const { result } = setup(makeData({ savedDraftCount: 0 }), { ...form1, ...narratives });
            expect(result.current.isRegenerateLimitReached).toBe(false);
        });

        it('follows a draft count that arrives after the first render', () => {
            (useFormikContext as Mock).mockReturnValue({ values: form1, setValues, validateForm });
            const { result, rerender } = renderHook(({ data }) => useStartupIndiaGenerate(data, onContinue), {
                initialProps: { data: makeData({ savedDraftCount: 0 }) },
            });
            expect(result.current.regenerationsLeft).toBe(3);

            rerender({ data: makeData({ savedDraftCount: 2 }) });

            expect(result.current.regenerationsLeft).toBe(1);
        });
    });
});
