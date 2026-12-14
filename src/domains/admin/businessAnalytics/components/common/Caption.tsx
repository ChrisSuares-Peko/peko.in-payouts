import TypographyText from '@components/atomic/typography/typographyText';

import { CaptionPart } from '../../types';

interface CaptionProps {
    parts: CaptionPart[];
    className?: string;
}

const PART_TONE: Record<NonNullable<CaptionPart['tone']>, string> = {
    success: 'text-success',
    danger: 'text-danger',
};

const Caption = ({ parts, className = 'text-xs' }: CaptionProps) => (
    <TypographyText className={`text-textGray ${className}`}>
        {parts.map((part, i) =>
            part.strong || part.tone ? (
                <strong
                    key={i}
                    className={`font-semibold ${part.tone ? PART_TONE[part.tone] : 'text-textPrimary'}`}
                >
                    {part.text}
                </strong>
            ) : (
                <span key={i}>{part.text}</span>
            )
        )}
    </TypographyText>
);

export default Caption;
