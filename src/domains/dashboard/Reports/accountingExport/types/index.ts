export type ExportScope = 'reports' | 'corporate-cards';

export type ProviderSlug = 'zoho-books' | 'quickbooks-online' | 'xero';

export type ProviderAvailability = 'AVAILABLE' | 'COMING_SOON';

export type IntegrationStatus = 'PENDING_ORG_SELECTION' | 'CONNECTED' | 'DISCONNECTED' | 'ERROR';

export type IntegrationErrorCode = 'AUTH' | 'RATE_LIMIT' | 'PROVIDER';

export interface AccessInfo {
    included: boolean;
    limit: number | null;
    used: number;
    remaining: number | null;
}

export interface IntegrationSummary {
    id: string;
    status: IntegrationStatus;
    organizationId: string | null;
    organizationName: string | null;
    currencyCode: string | null;
    isActive: boolean;
    chartSyncedAt: string | null;
    lastErrorCode: IntegrationErrorCode | null;
    lastError: string | null;
    lastErrorAt: string | null;
    connectedAt: string | null;
}

export interface ProviderOverview {
    slug: ProviderSlug;
    name: string;
    availability: ProviderAvailability;
    integration: IntegrationSummary | null;
}

export interface GstState {
    code: string;
    name: string;
}

export interface OverviewResponse {
    access: AccessInfo;
    plan: { name: string | null; renewsOn: string | null };
    active: ProviderSlug | null;
    providers: ProviderOverview[];
    states: GstState[];
}

export interface CardAccount {
    id: string;
    name: string;
}

export interface CardOverviewResponse extends OverviewResponse {
    cardAccount: CardAccount | null;
    cardAccountSuggestedName: string;
}

export type CardAccountPayload = { accountId: string } | { create: { name: string } };

export interface ProviderOrganization {
    organizationId: string;
    organizationName: string;
    currencyCode: string | null;
}

export interface ChartAccount {
    id: string;
    name: string;
    code: string | null;
    type: string;
    group: 'BANK' | 'OTHER';
}

export interface ChartVendor {
    id: string;
    name: string;
    gstNo: string | null;
}

export interface ChartTax {
    id: string;
    name: string;
    rate: number;
    kind: 'IGST' | 'GST' | 'OTHER';
}

export interface ChartResponse {
    accounts: ChartAccount[];
    vendors: ChartVendor[];
    taxes: ChartTax[];
    syncedAt: string;
}

export type SourceType = 'ORDER' | 'SUBSCRIPTION' | 'CARD';

export type EntryKind =
    | 'SERVICE'
    | 'PLATFORM_FEE'
    | 'CASHBACK'
    | 'SERVICE_REFUND'
    | 'PLATFORM_FEE_REFUND'
    | 'CASHBACK_REVERSAL'
    | 'CARD_SPEND'
    | 'CARD_REFUND';

export type EntryType = 'expense' | 'expense_refund' | 'other_income';

export type EntryDirection = 'OUT' | 'IN';

export type GstTreatment = 'business_gst' | 'business_none' | 'overseas' | 'consumer';

export type ExportBucket = 'ALL' | 'READY' | 'NEEDS_MAPPING' | 'FAILED' | 'EXPORTED';

export type RowBucket = 'READY' | 'NEEDS_MAPPING' | 'FAILED' | 'EXPORTED' | 'INFO';

export type RecordStatus = 'PENDING' | 'EXPORTED' | 'FAILED';

export type PaymentModeFilter = 'WALLET' | 'GATEWAY' | 'GATEWAY_WALLET' | 'BANK_TRANSFER';

export type CardApproval = 'Pending' | 'Approved' | 'Rejected';

export interface CardRowInfo {
    last4: string | null;
    member: string | null;
    holderId: string | null;
    merchant: string | null;
    merchantCity: string | null;
    category: string | null;
    channel: string | null;
    approval: CardApproval | null;
    approvalReason: string | null;
    parentCorporateTxnId: string | null;
    statusLabel: string | null;
}

export interface RowMappingSnapshot {
    debitAccountId: string;
    debitAccountName: string | null;
    creditAccountId: string;
    creditAccountName: string | null;
    vendorId: string | null;
    vendorName: string | null;
    taxId: string | null;
    taxLabel: string | null;
    gstTreatment: GstTreatment | null;
    sourceOfSupply: string | null;
    destinationOfSupply: string | null;
    hsnOrSac: string | null;
    gstin: string | null;
    reverseCharge?: boolean;
    description: string;
}

export interface ExportRowRecord {
    id: string | null;
    status: RecordStatus;
    batchId: string | null;
    mapping: RowMappingSnapshot | null;
    providerEntryId: string | null;
    parentEntryId: string | null;
    errorMessage: string | null;
    errorHint: string | null;
    errorAt: string | null;
    exportedAt: string | null;
    attempts: number;
}

export interface SuggestedMapping {
    debitAccountId: string | null;
    debitAccountName: string | null;
    creditAccountId: string | null;
    creditAccountName: string | null;
    vendorId: string | null;
    vendorName: string | null;
    taxId: string | null;
    taxLabel: string | null;
    gstTreatment: GstTreatment | null;
    sourceOfSupply: string | null;
    destinationOfSupply: string | null;
    hsnOrSac: string | null;
    gstin: string | null;
    reverseCharge?: boolean;
    description: string;
}

export interface RowDefaults {
    sourceOfSupply: string | null;
    destinationOfSupply: string | null;
    gstTreatment: GstTreatment | null;
    gstin: string | null;
    description: string;
}

export interface RowGst {
    ratePct: number | null;
    isInterState: boolean;
    igst: number;
    cgst: number;
    sgst: number;
}

export interface RowRefund {
    amount: number;
    cashback: number;
    date: string | null;
}

export interface RowDependency {
    kind: EntryKind;
    corporateTxnId?: string | null;
    status: RecordStatus | null;
    providerEntryId: string | null;
}

export interface ExportRow {
    rowKey: string;
    entryKey: string;
    kind: EntryKind;
    kindLabel: string;
    entryType: EntryType | null;
    direction: EntryDirection;
    exportable: boolean;
    refundOf: EntryKind | null;
    sourceType: SourceType;
    corporateTxnId: string;
    orderId: number | null;
    transactionId: number | null;
    date: string;
    orderDate: string;
    operator: string;
    serviceCategory: string | null;
    accessKey: string | null;
    ruleKey: string | null;
    vendorName: string | null;
    vendorGstNo: string | null;
    paymentMode: string | null;
    amount: number;
    orderAmount: number;
    platformFee: number;
    cashback: number;
    refund: RowRefund | null;
    gst: RowGst | null;
    defaults: RowDefaults;
    suggestedMapping: SuggestedMapping | null;
    dependsOn: RowDependency | null;
    bucket: RowBucket;
    record: ExportRowRecord | null;
    card?: CardRowInfo | null;
}

export interface BucketCounts {
    all: number;
    ready: number;
    needsMapping: number;
    failed: number;
    exported: number;
}

export interface CardFilterOption {
    last4: string | null;
    holderId: string | null;
    holderName: string | null;
}

export interface MemberFilterOption {
    userId: string;
    name: string | null;
}

export interface TransactionsQuery {
    from: string;
    to: string;
    category?: string;
    paymentMode?: PaymentModeFilter | '';
    cardLast4?: string;
    userId?: string;
    search?: string;
    bucket: ExportBucket;
    sourceType?: 'ALL' | SourceType;
    page: number;
    itemsPerPage: number;
}

export interface TransactionsResponse {
    rows: ExportRow[];
    count: number;
    buckets: BucketCounts;
    filters: { categories: string[]; cards?: CardFilterOption[]; members?: MemberFilterOption[] };
    active: ProviderSlug | null;
    cardAccount?: CardAccount | null;
    capped?: boolean;
}

export interface RowMapping {
    debitAccountId: string | null;
    creditAccountId: string | null;
    vendorId: string | null;
    taxId: string | null;
    gstTreatment: GstTreatment | null;
    sourceOfSupply: string | null;
    destinationOfSupply: string | null;
    hsnOrSac: string;
    gstin: string;
    reverseCharge: boolean;
    description: string;
}

export interface RowDraft {
    mapping: RowMapping;
    dirty: boolean;
}

export type MappingField = keyof RowMapping;

export type BulkField = 'debitAccountId' | 'creditAccountId' | 'vendorId' | 'taxId';

export interface ExportItemMapping {
    debitAccountId: string;
    creditAccountId: string;
    vendorId: string | null;
    taxId: string | null;
    gstTreatment: GstTreatment | null;
    sourceOfSupply: string | null;
    destinationOfSupply: string | null;
    hsnOrSac: string | null;
    gstin: string | null;
    reverseCharge: boolean;
    description: string;
}

export interface CardExportItemMapping {
    accountId: string;
    vendorId: string | null;
    taxId: string | null;
    gstTreatment: GstTreatment | null;
    sourceOfSupply: string | null;
    destinationOfSupply: string | null;
    hsnOrSac: string | null;
    gstin: string | null;
    reverseCharge: boolean;
    description: string;
}

export interface OrderExportItem {
    rowKey: string;
    sourceType: 'ORDER' | 'SUBSCRIPTION';
    corporateTxnId: string;
    kind: EntryKind;
    mapping: ExportItemMapping;
    saveAsRule: boolean;
}

export interface CardExportItem {
    rowKey: string;
    sourceType: 'CARD';
    corporateTxnId: string;
    kind: EntryKind;
    mapping: CardExportItemMapping;
    saveAsRule: boolean;
}

export type ExportItem = OrderExportItem | CardExportItem;

export interface RetryEntry {
    corporateTxnId: string;
    kind: EntryKind;
}

export interface ExportResultItem {
    rowKey: string | null;
    corporateTxnId: string;
    kind: EntryKind | null;
    status: 'EXPORTED' | 'FAILED' | 'SKIPPED';
    errorMessage: string | null;
    errorHint: string | null;
    providerEntryId: string | null;
}

export interface ExportResponse {
    batchId: string;
    results: ExportResultItem[];
    authError: boolean;
    rateLimited: boolean;
    limitReached: boolean;
}

export type HistoryStatus = 'COMPLETED' | 'PARTIAL' | 'FAILED' | 'IN_PROGRESS';

export interface HistoryRow {
    batchId: string;
    exportedOn: string;
    dateRange: { from: string | null; to: string | null };
    provider: string;
    providerName: string;
    entries: number;
    exported: number;
    failed: number;
    pending: number;
    status: HistoryStatus;
}

export interface HistoryResponse {
    rows: HistoryRow[];
    count: number;
}

export interface LockedPlan {
    id: number;
    packageName: string;
    monthlyPrice: number;
    serviceList: string;
}

export interface ExportFilters {
    from: string;
    to: string;
    category: string;
    paymentMode: PaymentModeFilter | '';
    cardLast4?: string;
    userId?: string;
    search: string;
}
