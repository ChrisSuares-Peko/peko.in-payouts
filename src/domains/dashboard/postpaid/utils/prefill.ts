import { initialValuesFor } from '@components/molecular/postpaidForm/formHelpers';
import { FormDefinition, FormValues } from '@components/molecular/postpaidForm/types';

import { PrefillSources } from '../types';

const clean = (value?: string | null) => (value ?? '').trim();

export const buildPrefill = (sources: PrefillSources): Record<string, string> => {
    const address = sources.address ?? {};
    const line = [clean(address.addressLine1), clean(address.addressLine2)]
        .filter(Boolean)
        .join(', ');
    const entries: [string, string][] = [
        ['corporate.name', clean(sources.companyName)],
        ['corporate.gstin', clean(sources.gstNumber)],
        ['corporate.pan', clean(sources.panNumber)],
        ['corporate.address.line', line],
        ['corporate.address.city', clean(address.city)],
        ['corporate.address.state', clean(address.state)],
        ['corporate.address.pinCode', clean(address.pincode)],
    ];
    return Object.fromEntries(entries.filter(([, value]) => value));
};

export const prefilledValues = (
    definition: FormDefinition,
    prefill: Record<string, string>,
    saved: Record<string, unknown> = {}
): FormValues => {
    const byKey: FormValues = {};
    definition.fields.forEach(field => {
        if (field.prefillFrom && prefill[field.prefillFrom])
            byKey[field.key] = prefill[field.prefillFrom];
    });
    Object.entries(saved).forEach(([key, value]) => {
        if (value !== undefined && value !== null) byKey[key] = value as FormValues[string];
    });
    return initialValuesFor(definition, byKey);
};

export const hasPrefilledField = (definition: FormDefinition, prefill: Record<string, string>) =>
    definition.fields.some(field => field.prefillFrom && prefill[field.prefillFrom]);
