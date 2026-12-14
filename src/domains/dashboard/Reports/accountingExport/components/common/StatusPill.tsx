import { ReactNode } from 'react';

export type PillTone = 'success' | 'warning' | 'neutral' | 'info' | 'danger' | 'accent' | 'brand';
export type PillSize = 'sm' | 'md';

const TONES: Record<PillTone, string> = {
    success: 'bg-success-surface text-green-700',
    warning: 'bg-warning-surface text-amber-700',
    neutral: 'bg-gray-100 text-textBody',
    info: 'bg-blue-50 text-blue-700',
    danger: 'bg-danger-surface text-red-700',
    accent: 'bg-[#f9f0ff] text-[#531dab]',
    brand: 'bg-bgLightPink text-danger',
};

const SIZES: Record<PillSize, string> = {
    sm: 'h-5 gap-1 px-2.5',
    md: 'h-6 gap-1.5 px-3',
};

interface StatusPillProps {
    label: string;
    tone: PillTone;
    size?: PillSize;
    icon?: ReactNode;
    className?: string;
}

const StatusPill = ({ label, tone, size = 'md', icon, className = '' }: StatusPillProps) => (
    <span
        className={`inline-flex items-center whitespace-nowrap rounded-full border-0 text-xs font-normal ${SIZES[size]} ${TONES[tone]} ${className}`}
    >
        {icon && (
            <span className="inline-flex" aria-hidden="true">
                {icon}
            </span>
        )}
        {label}
    </span>
);

export default StatusPill;
