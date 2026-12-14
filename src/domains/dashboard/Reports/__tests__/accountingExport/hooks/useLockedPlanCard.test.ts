import { describe, expect, it } from 'vitest';

import { accessKeys } from '@utils/accessKeys';

import {
    describeServices,
    pickLockedPlan,
} from '../../../accountingExport/hooks/useLockedPlanCard';

const pkg = (id: number, priorityLevel: number, monthly: string, keys: string[]) => ({
    id,
    packageName: `Plan ${id}`,
    packagePrices: { monthly, annually: '0' },
    description: '',
    serviceList: 'Payroll, eSign',
    discount: { monthly: 0, annually: 0 },
    services: keys.map(accessKey => ({
        serviceOperatorId: 1,
        serviceName: accessKey,
        accessKey,
        unitPrice: 0,
        baseLimit: 0,
        isDynamicUnitPricing: false,
    })),
    priorityLevel,
    packageLogo: '',
});

describe('pickLockedPlan', () => {
    it('picks the cheapest higher plan that carries the service', () => {
        const plan = pickLockedPlan({
            packages: [
                pkg(1, 1, '0', []),
                pkg(2, 2, '999', ['accounting_export']),
                pkg(3, 3, '499', ['accounting_export']),
                pkg(4, 4, '1999', []),
            ],
            currentPackageId: 1,
            currentPlanPriorityLevel: 1,
        });

        expect(plan).toEqual({
            id: 3,
            packageName: 'Plan 3',
            monthlyPrice: 499,
            serviceList: '',
        });
    });

    it('ignores plans at or below the current level and never offers an individual purchase', () => {
        const plan = pickLockedPlan({
            packages: [pkg(1, 1, '0', ['accounting_export']), pkg(2, 2, '999', [])],
            currentPackageId: 2,
            currentPlanPriorityLevel: 2,
            individualPlans: [
                {
                    id: 9,
                    packageName: 'Accounting Export add-on',
                    packagePrices: { monthly: '299', annually: '2990' },
                    description: '',
                    discount: { monthly: '0', annually: '0' },
                    accessCode: 'accounting_export',
                    packageLogo: '',
                    serviceList: '',
                    priorityLevel: 1,
                },
            ],
        });

        expect(plan).toBeNull();
        expect(pickLockedPlan(false)).toBeNull();
        expect(
            pickLockedPlan({ packages: [], currentPackageId: 1, currentPlanPriorityLevel: 1 })
        ).toBeNull();
    });
});

describe('plan card copy and price', () => {
    it('names the other services in plan order, trims a long list and applies the monthly discount', () => {
        const services = [
            accessKeys.accountingExport,
            accessKeys.payroll,
            'svc_a',
            'svc_b',
            'svc_c',
            'svc_d',
            'svc_e',
        ].map(accessKey => ({
            serviceOperatorId: 1,
            serviceName: accessKey,
            accessKey,
            unitPrice: 0,
            baseLimit: 0,
            isDynamicUnitPricing: false,
        }));
        const text = describeServices(services);
        expect(text).toBe('Payroll, svc_a, svc_b, svc_c and 2 more');
        expect(text).not.toContain('Accounting Export');
        expect(describeServices(services.slice(0, 3))).toBe('Payroll and svc_a');

        const discounted = {
            ...pkg(5, 5, '999', ['accounting_export']),
            discount: { monthly: 100, annually: 0 },
        };
        expect(
            pickLockedPlan({
                packages: [discounted],
                currentPackageId: 1,
                currentPlanPriorityLevel: 1,
            })
        ).toMatchObject({ id: 5, monthlyPrice: 899 });
    });
});
