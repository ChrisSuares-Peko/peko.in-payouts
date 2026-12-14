export type payload = {
    userId: number;
    userType: string;
};

export type supportTicketListing = payload & {
    fromDate?: string;
    toDate?: string;
    page: number;
    module?: string;
};
export type ticketListingResponse = {
    data: Tickets[];
    total: number;
};

export type TicketUpdate = {
    date: string;
    name: string;
    admin: boolean;
    message: string[];
};
export interface Tickets {
    id: number;
    type: string;
    module: string;
    description: string;
    screenshotImage: string;
    status: string;
    chats: TicketUpdate[];
    subject: string;
    updatedAt: string;
    systemUserId: string;
    corporateUserId: number;
    createdAt: string;
    ticketId: number;
    issueType: string;
}
export type ticketListingTableData = {
    date: string;
    issueType: string;
    description: string;
    screenshotImage?: string | null;
    id: number;
    module: string;
    updates?: number | string;
    status: string;
    view: string;
    ticketId: number;
};

export type supportTicketRaise = {
    userId: number;
    userType: string;
    TicketData: {
        corporateUserId: number;
        description: string;
        issueType: string;
        module: string;
        screenshot: string;
        screenshotImageFormat: string;
    };
};

export type updateTicketResponse = {
    body: string;
};
// "attachments": [
//     {
//         "id": 1060013620106,
//         "content_type": "image/png",
//         "size": 141006,
//         "name": "screenshot.png",
//         PROTOTYPE-SETUP: redacted AWS access key id + presigned signature from this sample URL; repo is public.
//         "attachment_url": "https://s3.ap-south-1.amazonaws.com/ind-cdn.freshdesk.com/data/helpdesk/attachments/production/1060013620106/original/screenshot.png?X-Amz-Algorithm=AWS4-HMAC-SHA256&X-Amz-Credential=%2F20240604%2Fap-south-1%2Fs3%2Faws4_request&X-Amz-Date=20240604T095558Z&X-Amz-Expires=300&X-Amz-SignedHeaders=host&X-Amz-Signature=",
//         "created_at": "2024-06-04T06:27:29Z",
//         "updated_at": "2024-06-04T06:27:29Z"
//     }
// ],

// ticket creation
export type supportTicketRaiseResponse = {
    issueType: string;
    module: string;
    description: string;
    screenshotImage: string;
    status: string;
    chats: any[]; // Assuming chat messages will be of any type
    createdAt: string; // Date string in ISO format
    updatedAt: string; // Date string in ISO format
    corporateUserId: string;
};
export type SupportTicketResponse = {
    cc_emails: string[];
    fwd_emails: string[];
    reply_cc_emails: string[];
    ticket_cc_emails: string[];
    fr_escalated: boolean;
    spam: boolean;
    email_config_id: number;
    group_id: number | null;
    priority: number;
    requester_id: number;
    responder_id: number | null;
    source: number;
    company_id: number | null;
    status: number;
    subject: string;
    support_email: string | null;
    to_emails: string[] | null;
    product_id: number;
    id: number;
    type: string;
    due_by: string;
    fr_due_by: string;
    is_escalated: boolean;
    description: string;
    description_text: string;
    custom_fields: {
        cf_module: string;
    };
    created_at: string;
    updated_at: string;
    tags: string[];
    attachments: object[] | [];
    form_id: number;
    nr_due_by: string | null;
    nr_escalated: boolean;
};

export type TicketRaisePayload = {
    userId: number;
    userType: string;
    description: string;
    issueType: string;
    module: string;
    screenshot: string;
    screenshotImageFormat: string;
};

// issue type listing
export interface IssueOption {
    value: string;
    label: string;
}

export interface issueListingResponse {
    issueTypes: IssueOption[];
}

// module listing
export interface ModuleOption {
    value: string;
    label: string;
}

export interface ModuleListingResponse {
    modules: ModuleOption[];
}

export interface LatestTicketResponse {
    module: string;
    lastRaisedAt: string | null;
}

// Faq listing
export type FAQ = {
    question: string;
    answer: string;
};

export type FAQListResponse = {
    faq: FAQ[];
};
export type FAQData = {
    question: string;
    answer: string;
}[];

export type FlattenedFAQData = {
    question: string;
    answer: string;
    category: string;
};

export type FAQDataResponse = {
    [category: string]: FAQ[]; // Using an index signature to allow any string as a key
};

export interface CategorizedFAQData {
    category: string;
    items: FAQ[];
}

export type UpdateTour = { type: 'All' } | { type: 'Single'; service: string };

export type productTourResponse = {
    result: productTour;
};

export type productTour = {
    productTour: {
        dashboard: boolean;
        payroll: boolean;
    };
};
