import { useEffect, useState } from 'react';

import { getPackages } from '@domains/dashboard/plans/api';
import { PackageService, PackagesData } from '@domains/dashboard/plans/types';
import { calculateDiscount, planServicesMap } from '@domains/dashboard/plans/utils';
import { accessKeys } from '@utils/accessKeys';

import { LockedPlan } from '../types';

const NAMED_SERVICES = 4;

const monthlyPrice = (price: string | number | undefined, discount: string | number | undefined) =>
    calculateDiscount(price ?? 0, Number(discount ?? 0) || 0).discountedAmount;

export const describeServices = (services: PackageService[] = []): string => {
    const names = services
        .filter(service => service.accessKey !== accessKeys.accountingExport)
        .map(service => ({
            label: planServicesMap[service.accessKey]?.label ?? service.serviceName,
            order: planServicesMap[service.accessKey]?.order ?? 999,
        }))
        .filter((service, index, list) => list.findIndex(s => s.label === service.label) === index)
        .sort((a, b) => a.order - b.order)
        .map(service => service.label);
    if (!names.length) return '';
    const shown = names.slice(0, NAMED_SERVICES);
    const rest = names.length - shown.length;
    if (rest > 0) return `${shown.join(', ')} and ${rest} more`;
    return shown.length > 1
        ? `${shown.slice(0, -1).join(', ')} and ${shown[shown.length - 1]}`
        : shown[0];
};

export const pickLockedPlan = (data: PackagesData | false | null): LockedPlan | null => {
    if (!data) return null;
    const candidates = (data.packages ?? [])
        .filter(
            plan =>
                plan.priorityLevel > (data.currentPlanPriorityLevel ?? 0) &&
                (plan.services ?? []).some(
                    service => service.accessKey === accessKeys.accountingExport
                )
        )
        .map(plan => ({
            plan,
            price: monthlyPrice(plan.packagePrices?.monthly, plan.discount?.monthly),
        }))
        .sort((a, b) => a.price - b.price);
    if (!candidates.length) return null;
    const { plan, price } = candidates[0];
    return {
        id: plan.id,
        packageName: plan.packageName,
        monthlyPrice: price,
        serviceList: describeServices(plan.services),
    };
};

export const useLockedPlanCard = () => {
    const [plan, setPlan] = useState<LockedPlan | null>(null);
    const [isLoading, setIsLoading] = useState(true);

    useEffect(() => {
        let active = true;
        getPackages().then(data => {
            if (!active) return;
            setPlan(pickLockedPlan(data));
            setIsLoading(false);
        });
        return () => {
            active = false;
        };
    }, []);

    return { plan, isLoading };
};
