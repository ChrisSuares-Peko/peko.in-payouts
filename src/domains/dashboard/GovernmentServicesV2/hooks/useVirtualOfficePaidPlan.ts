import { useEffect, useState } from 'react';

import { getVendorServiceDetailsApi } from '../apis';
import { stateForPlan } from '../utils/virtualOfficeForm';

interface PaidPlan {
    catalogId: string;
    state: string;
    engagementServiceId: number | null;
}

// The plan paid for fixes the office state, and its engagement_launch names the service the
// company documents are configured on (the catalog service 349 only carries GST Certificate).
export default function useVirtualOfficePaidPlan(
    userId: number,
    role: string,
    serviceId: number | null | undefined,
    paidCatalogId: string | null
) {
    const [resolved, setResolved] = useState<PaidPlan | null>(null);

    useEffect(() => {
        if (serviceId == null || !paidCatalogId) return;
        getVendorServiceDetailsApi(userId, role, serviceId, true).then((plans) => {
            const paid = plans.find((plan) => String(plan.id) === paidCatalogId);
            setResolved({
                catalogId: paidCatalogId,
                state: stateForPlan(paid?.service_name, paid?.variant_name),
                engagementServiceId: Number(paid?.engagement_launch) || null,
            });
        });
    }, [userId, role, serviceId, paidCatalogId]);

    const current = resolved?.catalogId === paidCatalogId ? resolved : null;
    return {
        planState: current?.state ?? '',
        engagementServiceId: current?.engagementServiceId ?? null,
        isLoadingPlan: serviceId != null && Boolean(paidCatalogId) && !current,
    };
}
