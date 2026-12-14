import { GENERIC_ERROR_MESSAGE } from '../utils/constants';

interface CtrlPayRequestErrorOptions {
    notified?: boolean;
    status?: number | null;
    details?: unknown;
}

export class CtrlPayRequestError extends Error {
    readonly notified: boolean;

    readonly status: number | null;

    readonly details: unknown;

    constructor(
        message: string,
        { notified = false, status = null, details = null }: CtrlPayRequestErrorOptions = {}
    ) {
        super(message);
        this.name = 'CtrlPayRequestError';
        this.notified = notified;
        this.status = status;
        this.details = details;
    }
}

export const attemptsRemainingOf = (error: unknown): number | null => {
    if (!(error instanceof CtrlPayRequestError)) return null;
    const { details } = error;
    if (typeof details !== 'object' || details === null) return null;
    const { attemptsRemaining } = details as { attemptsRemaining?: unknown };
    return typeof attemptsRemaining === 'number' &&
        Number.isInteger(attemptsRemaining) &&
        attemptsRemaining >= 0
        ? attemptsRemaining
        : null;
};

export const failureMessage = (error: unknown): string | null => {
    if (error instanceof CtrlPayRequestError) return error.notified ? null : error.message;
    return GENERIC_ERROR_MESSAGE;
};
