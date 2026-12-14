export type AnalyticsTab = 'growth' | 'customers' | 'services';
export type SalesMetric = 'sales' | 'netRevenue';
export type SalesPeriod = 'day' | 'week' | 'month' | 'quarter';
export type RenewalView = 'renewedVsLost' | 'upcoming';
export type RenewalPeriod = 'day' | 'month';
export type ValueTone = 'brand' | 'success' | 'ink';

// A caption is plain text with some parts in bold, e.g. "**977** companies · **38** freelancers".
export interface CaptionPart {
    text: string;
    strong?: boolean;
    tone?: 'success' | 'danger';
}

export interface KpiItem {
    key: string;
    label: string;
    info: string;
    value: string;
    tone: ValueTone;
    highlight?: boolean;
    caption: CaptionPart[];
    // Shown in place of the value and caption when there is nothing to measure yet.
    emptyText?: string;
}

export interface SignupSource {
    key: string;
    name: string;
    description: string;
    signedUp: number;
    usingPeko: number;
}

export interface PlanRow {
    key: string;
    source: string;
    free: number;
    go: number;
    plus: number;
    total: number;
    isTotal?: boolean;
}

export interface SalesPoint {
    label: string;
    fullLabel: string;
    value: number;
}

export interface Performer {
    key: string;
    name: string;
    businesses: number;
    sales: number;
}

export interface GrowthAnalytics {
    kpis: KpiItem[];
    signupSources: SignupSource[];
    plans: PlanRow[];
    topPartners: Performer[];
    topResellers: Performer[];
}

export type CustomerSourceTone = 'brand' | 'ink' | 'neutral';

export interface CustomerSource {
    key: string;
    label: string;
    count: number;
    tone: CustomerSourceTone;
}

export interface RenewalPoint {
    label: string;
    renewed: number;
    lost: number;
}

export interface BarItem {
    key: string;
    label: string;
    value: number;
}

export interface CancellationReason {
    key: string;
    label: string;
    count: number | null;
}

export interface SupportSummary {
    total: number;
    open: number;
    closed: number;
}

export interface ProfileGroup {
    key: string;
    title: string;
    subtitle?: string;
    info?: string;
    // How many grey placeholder bars to draw until the real data is collected.
    placeholderRows: number;
}

export interface SegmentInsight {
    key: string;
    label: string;
}

// Placeholder table row; the cells render as grey bars until segment data is collected.
export interface SegmentRow {
    key: string;
}

export interface ProfileCompleteness {
    location: number;
    size: number;
    lineOfBusiness: number;
}

export interface CustomersAnalytics {
    sources: CustomerSource[];
    kpis: KpiItem[];
    cancellationReasons: CancellationReason[];
    timeBeforeLeaving: BarItem[];
    averageRating: number | null;
    support: SupportSummary;
    supportIssues: BarItem[];
    profileGroups: ProfileGroup[];
    segmentInsights: SegmentInsight[];
    segments: SegmentRow[];
    completeness: ProfileCompleteness;
}

// Response shapes of the others/analytics APIs (plain numbers; utils/mappers turns them into the view models above).
export type ApiSource = 'Direct' | 'Partner' | 'Reseller';

export interface ApiPerformer {
    rank: number;
    name: string;
    businesses: number;
    sales: number;
    subscriptionRevenue: number;
}

export interface GrowthAnalyticsResponse {
    totalCustomers: { customers: number; companies: number; freelancers: number };
    totalSales: { totalSales: number; orders: number };
    netRevenue: number;
    activeSubscribers: { activeSubscribers: number; paying: number; freeOnly: number };
    signupSources: { source: ApiSource; signedUp: number; usingPeko: number; pctUsing: number }[];
    plans: {
        source: ApiSource | 'Total';
        freeBasic: number;
        pekoGo: number;
        pekoPlus: number;
        total: number;
    }[];
    topPartners: ApiPerformer[];
    topResellers: ApiPerformer[];
}

export interface PerformanceBucket {
    start: string;
    end: string;
    sales: number;
    netRevenue: number;
}

export interface CustomersAnalyticsResponse {
    activeCustomers: { source: ApiSource; activeCustomers: number; pct: number }[];
    renewalRate: {
        decided: number;
        retained: number;
        lost: number;
        renewalRatePct: number | null;
        churnRatePct: number | null;
    };
    dueForRenewal: {
        dueNext30: number;
        setToRenew: number;
        alreadyCancelled: number;
        renewalValue: number;
        atRisk: number;
    };
    timeBeforeLeaving: { key: string; label: string; lostSubscriptions: number }[];
    support: { ticketsRaised: number; stillOpen: number; closed: number };
    supportIssues: { issue: string; tickets: number }[];
    completeness: { state: number; size: number; industry: number };
    cancellationReasons: null;
    averageRating: number | null;
}

export interface RenewedVsLostBucket {
    period: string;
    renewed: number;
    lost: number;
}

export interface UpcomingRenewalBucket {
    period: string;
    setToRenew: number;
    leaving: number;
}

export type ServiceKind = 'service' | 'plan';
export type ServicePeriod = 'day' | 'week' | 'month' | 'year';
export type ServiceMeasure = 'gmv' | 'collected' | 'subscriptionRevenue';
export type ServiceRankBy = 'amount' | 'activeCustomers' | 'newCustomers';
export type ServiceTrendMetric = 'amount' | 'transactions' | 'newCustomers';
export type ChangeTone = 'up' | 'down' | 'flat' | 'new' | 'none';

export interface Change {
    tone: ChangeTone;
    text: string;
}

export interface ServiceSelection {
    kind: ServiceKind;
    id: string;
}

export interface ServiceItem extends ServiceSelection {
    key: string;
    name: string;
    category: string;
    typeLabel: 'service' | 'plan' | 'add-on';
    measure: ServiceMeasure;
    amount: number;
    transactions: number;
    totalCustomers: number;
    activeCustomers: number;
    activeCustomersPrevious: number;
    amountThisMonth: number;
    amountPreviousMonth: number;
    newCustomersThisMonth: number;
    newCustomersPreviousMonth: number;
    amountRank: number;
}

export interface ServicesOverview {
    totalCustomersOnPeko: number;
    services: ServiceItem[];
    plans: ServiceItem[];
}

export interface SourceCustomers {
    source: ApiSource;
    totalCustomers: number;
    activeCustomers: number;
}

export interface SourceActivity {
    source: ApiSource;
    newCustomers: number;
    transactions: number;
    amount: number;
    totalCustomers: number;
}

export interface ActivityBucket {
    start: string;
    label: string;
    fullLabel: string;
    sources: SourceActivity[];
}

export interface ServiceDetail extends ServiceSelection {
    key: string;
    name: string;
    category: string;
    typeLabel: ServiceItem['typeLabel'];
    measure: ServiceMeasure;
    totalCustomersOnPeko: number;
    sources: SourceCustomers[];
    series: Record<ServicePeriod, ActivityBucket[]>;
}

interface ApiServiceRowBase {
    id: string;
    name: string;
    category: string;
    isOffered: boolean;
    totalCustomers: number;
    activeCustomers: number;
    activeCustomersPrevious: number;
    newCustomersThisMonth: number;
    newCustomersPreviousMonth: number;
}

export type ApiServiceRow = ApiServiceRowBase &
    (
        | {
              measure: 'gmv';
              gmv: number;
              orders: number;
              gmvThisMonth: number;
              gmvPreviousMonth: number;
          }
        | {
              measure: 'collected';
              collected: number;
              payments: number;
              collectedThisMonth: number;
              collectedPreviousMonth: number;
          }
    );

export interface ApiPlanRow {
    id: string;
    name: string;
    type: 'plan' | 'addon';
    subscriptionRevenue: number;
    subscriptions: number;
    totalCustomers: number;
    activeCustomers: number;
    activeCustomersPrevious: number;
    subscriptionRevenueThisMonth: number;
    subscriptionRevenuePreviousMonth: number;
    newCustomersThisMonth: number;
    newCustomersPreviousMonth: number;
}

export interface ServicesOverviewResponse {
    totalCustomersOnPeko: number;
    services: ApiServiceRow[];
    plans: ApiPlanRow[];
}

export interface ApiActivityBucket<T> {
    start: string;
    end: string;
    sources: T[];
}

interface ApiActivityBase {
    source: ApiSource;
    newCustomers: number;
    totalCustomers: number;
}

export interface ApiServiceActivity extends ApiActivityBase {
    orders: number;
    gmv: number;
}

export interface ApiCollectionActivity extends ApiActivityBase {
    payments: number;
    collected: number;
}

export interface ApiPlanActivity extends ApiActivityBase {
    subscriptions: number;
    subscriptionRevenue: number;
}

interface ApiServiceDetailBase {
    id: string;
    name: string;
    totalCustomersOnPeko: number;
    sources: SourceCustomers[];
}

interface ApiServiceOnlyDetail extends ApiServiceDetailBase {
    kind: 'service';
    category: string;
    isOffered: boolean;
}

export type ServiceDetailResponse =
    | (ApiServiceOnlyDetail & {
          measure: 'gmv';
          series: Record<ServicePeriod, ApiActivityBucket<ApiServiceActivity>[]>;
      })
    | (ApiServiceOnlyDetail & {
          measure: 'collected';
          series: Record<ServicePeriod, ApiActivityBucket<ApiCollectionActivity>[]>;
      })
    | (ApiServiceDetailBase & {
          kind: 'plan';
          type: 'plan' | 'addon';
          series: Record<ServicePeriod, ApiActivityBucket<ApiPlanActivity>[]>;
      });

export type CustomerStatus = 'Active' | 'At risk' | 'Lapsed' | 'Lost';

export type CustomerMeasure = Extract<ServiceMeasure, 'gmv' | 'collected'>;

export interface ServiceCustomer {
    rank: number;
    businessId: string;
    name: string;
    source: ApiSource;
    transactions: number;
    amount: number;
    sharePct: number;
    lastOrder: string;
    status: CustomerStatus;
}

export interface ServiceCustomers {
    id: string;
    name: string;
    measure: CustomerMeasure;
    period: ServicePeriod;
    customersInPeriod: number;
    amountInPeriod: number;
    customers: ServiceCustomer[];
}

interface ApiServiceCustomerBase {
    businessId: string;
    name: string;
    source: ApiSource;
    sharePct: number;
    lastOrder: string;
    status: CustomerStatus;
}

interface ApiServiceCustomersBase {
    id: string;
    name: string;
    category: string;
    isOffered: boolean;
    period: ServicePeriod;
}

export type ServiceCustomersResponse =
    | (ApiServiceCustomersBase & {
          measure: 'gmv';
          inPeriod: { customers: number; gmv: number };
          customers: (ApiServiceCustomerBase & { orders: number; gmv: number })[];
      })
    | (ApiServiceCustomersBase & {
          measure: 'collected';
          inPeriod: { customers: number; collected: number };
          customers: (ApiServiceCustomerBase & { payments: number; collected: number })[];
      });

export interface ServiceCategoryRow {
    id: string;
    name: string;
    accessKey: string;
    isActive: boolean;
    category: string | null;
    displayName: string | null;
    showOnDashboard: boolean | null;
}

export interface ServiceCategories {
    categories: string[];
    services: ServiceCategoryRow[];
}

export interface ServiceCategoryInput {
    category: string;
    displayName: string;
    showOnDashboard: boolean;
}
