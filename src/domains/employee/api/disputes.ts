import { SuccessGenericResponse } from '@customtypes/general';
import { ApiClient } from '@src/services/config';

import { OnboardingScope } from './onboarding';

// Corrected times (ISO date-times) the employee asks HR to apply — optional on every dispute.
export interface DisputeTimes {
    requestedCheckIn?: string;
    requestedCheckOut?: string;
}

export interface RaiseDisputeBody extends DisputeTimes {
    attendanceId: string;
    reason: string;
    supportingDocs?: { base64: string; format: string };
}

const base = ({ userType, userId }: OnboardingScope) => `${userType}/${userId}/payroll`;

export const raiseDisputeApi = async (
    scope: OnboardingScope,
    body: RaiseDisputeBody
): Promise<unknown> => {
    const resp: SuccessGenericResponse<unknown> = await ApiClient.post(
        `${base(scope)}/leave/disputes`,
        body
    );
    return resp.data;
};
