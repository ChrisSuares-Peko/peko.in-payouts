import { useEffect, useState } from 'react';

import { getVendorServiceDetailsApi } from '../apis';
import { IdentityPath, identityPathForVariant, resolveCertificateAuthority } from '../utils/dscForm';

interface PaidVariant {
    catalogId: string;
    identityPath: IdentityPath;
    certificateAuthority: string;
    engagementServiceId: number | null;
}

// The variant the customer paid for (Individual / Organization / DGFT / Foreign DSC …) decides the
// identity path, and carries the pre-assigned Certificate Authority (partner_name / partner_bid).
export default function useDscPaidVariant(
    userId: number,
    role: string,
    serviceId: number | null | undefined,
    paidCatalogId: string | null
) {
    const [resolved, setResolved] = useState<PaidVariant | null>(null);

    useEffect(() => {
        if (serviceId == null || !paidCatalogId) return;
        getVendorServiceDetailsApi(userId, role, serviceId, true).then((variants) => {
            const paid = variants.find((variant) => String(variant.id) === paidCatalogId);
            setResolved({
                catalogId: paidCatalogId,
                identityPath: identityPathForVariant(paid?.service_name, paid?.variant_name),
                certificateAuthority: resolveCertificateAuthority(paid?.partner_name, paid?.partner_bid),
                engagementServiceId: Number(paid?.engagement_launch) || null,
            });
        });
    }, [userId, role, serviceId, paidCatalogId]);

    // Derived, so the render that first sees a new paidCatalogId already counts as loading.
    const current = resolved?.catalogId === paidCatalogId ? resolved : null;
    return {
        identityPath: current?.identityPath ?? ('indian' as IdentityPath),
        certificateAuthority: current?.certificateAuthority ?? '',
        engagementServiceId: current?.engagementServiceId ?? null,
        isLoadingVariant: serviceId != null && Boolean(paidCatalogId) && !current,
    };
}
