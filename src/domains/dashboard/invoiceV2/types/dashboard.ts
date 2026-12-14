export type DashboardStats = {
    totalInvoices: number;
    totalSales: number;
    totalReceived: number;
    outstandingAmount: number;
    // Breakdown behind Total Sales:
    // totalSales = totalInvoiced − totalCredited = totalReceived + outstandingAmount − refundDue
    totalInvoiced?: number;
    totalCredited?: number;
    // Credit notes on already-paid invoices, owed back to the customer.
    refundDue?: number;
    // null = no trend: first days of the month, or nothing in the same days of last month.
    salesVsLastMonthPercent: number | null;
    receivedVsLastMonthPercent: number | null;
};

export type RecentInvoice = {
    id: number;
    name: string;
    date: string;
    amount: number;
    isCredit: boolean;
};

export type QuickAccessItem = {
    id: string;
    label: string;
    icon: string;
    onClick?: () => void;
    disabled?: boolean;
};
