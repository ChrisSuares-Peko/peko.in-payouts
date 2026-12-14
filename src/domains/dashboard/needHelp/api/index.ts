import { SuccessGenericResponse, UserPayload } from '@customtypes/general';
import { ApiClient } from '@src/services/config';

import {
    supportTicketListing,
    ticketListingResponse,
    TicketRaisePayload,
    issueListingResponse,
    ModuleListingResponse,
    LatestTicketResponse,
    UpdateTour,
    productTourResponse,
    SupportTicketResponse,
    FAQ,
} from '../types/type';

export const ticketListing = async ({
    userId,
    userType,
    page,
    fromDate,
    module,
    toDate,
}: supportTicketListing) => {
    try {
        const res: SuccessGenericResponse<ticketListingResponse> = await ApiClient.get(
            `${userType}/${userId}/others/support/tickets`,
            {
                params: {
                    from: fromDate,
                    to: toDate,
                    itemsPerPage: 10,
                    searchText: '',
                    page,
                    module,
                },
            }
        );

        const { data } = res;
        return data;
    } catch (error) {
        return false;
    }
};
export const getLatestTicket = async ({
    userId,
    userType,
    module,
}: UserPayload & { module: string }) => {
    try {
        const res: SuccessGenericResponse<LatestTicketResponse> = await ApiClient.get(
            `${userType}/${userId}/others/support/tickets/latest`,
            { params: { module } }
        );
        const { data } = res;
        return data;
    } catch (error) {
        return false;
    }
};
export const ticketRaise = async (payload: TicketRaisePayload) => {
    try {
        const res: SuccessGenericResponse<SupportTicketResponse> = await ApiClient.post(
            `${payload.userType}/${payload.userId}/others/support`,
            payload
        );
        // const { data } = res;
        return res;
    } catch (error) {
        return false;
    }
};
export const getFaq = async (faqCategory: string) => {
    try {
        const res: SuccessGenericResponse<FAQ[]> = await ApiClient.get(
            `user/general/support/faq?category=${faqCategory}`
        );
        const { data } = res;

        return data;
    } catch (error) {
        return false;
    }
};
export const issueTypeListing = async () => {
    try {
        const res: SuccessGenericResponse<issueListingResponse> = await ApiClient.get(
            'user/general/support/issueType'
        );

        const { data } = res;

        return data;
    } catch (error) {
        return false;
    }
};
export const moduleTypeListing = async () => {
    try {
        const res: SuccessGenericResponse<ModuleListingResponse> = await ApiClient.get(
            'user/general/support/modules'
        );
        const { data } = res;
        return data;
    } catch (error) {
        return false;
    }
};
export const updateProductTour = async (payload: UserPayload & UpdateTour) => {
    try {
        const res: SuccessGenericResponse<productTourResponse> = await ApiClient.put(
            `${payload.userType}/${payload.userId}/others/productTour`,
            payload
        );
        const { data } = res;
        return data;
    } catch (error) {
        return false;
    }
};
