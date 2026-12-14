import { ReactNode } from 'react';

import { Flex, Tag } from 'antd';

import TypographyText from '@components/atomic/typography/typographyText';

interface ComingSoonOverlayProps {
    title: string;
    description: string;
    footer?: ReactNode;
    children: ReactNode;
}

// Shows the section greyed out and inert, with a "Coming soon" card on top.
const ComingSoonOverlay = ({ title, description, footer, children }: ComingSoonOverlayProps) => (
    <div className="relative">
        <div
            aria-hidden="true"
            className="pointer-events-none select-none opacity-[0.45] grayscale"
        >
            {children}
        </div>
        <Flex
            vertical
            align="center"
            gap={8}
            role="status"
            className="absolute left-1/2 top-24 w-[min(440px,calc(100%-32px))] -translate-x-1/2 rounded-xl border border-borderGray bg-white px-6 pb-4 pt-5 text-center shadow-lg"
        >
            <Tag className="!m-0 rounded-full !border-brandColor/20 !bg-brandColor/5 px-2.5 text-xs font-semibold !text-brandColor">
                Coming soon
            </Tag>
            <TypographyText className="text-base font-semibold">{title}</TypographyText>
            <TypographyText className="text-sm text-textGray">{description}</TypographyText>
            {footer && (
                <div className="mt-1 w-full border-t border-borderDivider pt-3">{footer}</div>
            )}
        </Flex>
    </div>
);

export default ComingSoonOverlay;
