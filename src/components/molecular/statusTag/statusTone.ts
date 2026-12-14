export type StatusTone = 'success' | 'info' | 'warning' | 'neutral' | 'muted';

export const TAG_CLASS = 'm-0 rounded-full border-0 px-2.5 text-xs font-medium leading-5';

export const TONE_CLASSES: Record<StatusTone, string> = {
    success: 'bg-statusSuccessBg text-statusSuccessText',
    info: 'bg-statusInfoBg text-statusInfoText',
    warning: 'bg-statusWarningBg text-statusWarningText',
    neutral: 'bg-statusNeutralBg text-statusNeutralText',
    muted: 'bg-bgLightGray text-muted',
};
