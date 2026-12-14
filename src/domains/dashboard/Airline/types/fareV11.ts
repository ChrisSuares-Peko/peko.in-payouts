import { APIPayload } from './apiPayloadTypes';

export type FareRuleV11Payload = APIPayload & {
    TraceId: string;
    ResultIndex: string;
};

export interface MiniFareRuleV11 {
    DepartureType?: string;
    FromDuration?: string;
    ToDuration?: string;
    // 0 = Refund, 1 = Reissue
    Type?: number;
    PaxPenalties?: { AirlineFee?: number; PassengerType?: number; Currency?: string }[];
}

export interface FareRuleV11Response {
    ResultIndex: string;
    NonRefundable?: boolean;
    fareRules: {
        Origin: string;
        Destination: string;
        FareRuleDetail: string;
        FareInclusions?: string[] | null;
        MiniFareRules?: { Currency?: string; Rules?: MiniFareRuleV11[] } | null;
    }[];
}

export interface FareInclusionItem {
    label: string;
    detail?: string;
    isChargeable: boolean;
}

export interface FareVariantDetails {
    inclusions: FareInclusionItem[];
    cancelFee: string | null;
}
