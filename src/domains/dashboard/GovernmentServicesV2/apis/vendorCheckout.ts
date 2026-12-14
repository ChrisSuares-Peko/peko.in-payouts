import { SuccessGenericResponse } from '@customtypes/general';
import { ApiClient } from '@src/services/config';

// IndiaFilings "Peko checkout" (DSC / Virtual Office): purchase creates the checkout from our own
// catalog row and returns the vendor page the customer pays on.
export const createVendorCheckoutApi = async (
    userId: string | number,
    userType: string,
    body: { applicationRowId: number; vendorCatalogId?: string }
): Promise<{ estimateId: string; redirectUrl: string } | null> => {
    try {
        const resp: SuccessGenericResponse<{ estimateId: string; redirectUrl: string }> = await ApiClient.post(
            `${userType}/${userId}/purchase/govt-services/v2/checkout`,
            body
        );
        return resp.data ?? null;
    } catch {
        return null;
    }
};

export type VendorCheckoutStatus =
    | { found: false }
    | {
          found: true;
          applicationRowId: number;
          paymentStatus: 'PENDING' | 'COMPLETED' | 'FAILED';
          applicationStatus: string;
          vendorCatalogId: string | null;
          serviceId: number | null;
          serviceName: string | null;
          variantName: string | null;
      };

// What IndiaFilings' checkout webhook has recorded so far, by the estimate_id from the return URL
// or by the application this browser started the checkout for.
export const getVendorCheckoutStatusApi = async (
    userId: string | number,
    userType: string,
    query: { estimateId: string } | { applicationRowId: number }
): Promise<VendorCheckoutStatus | null> => {
    try {
        const resp: SuccessGenericResponse<VendorCheckoutStatus> = await ApiClient.get(
            `${userType}/${userId}/purchase/govt-services/v2/checkout/status`,
            { params: query }
        );
        return resp.data ?? null;
    } catch {
        return null;
    }
};
