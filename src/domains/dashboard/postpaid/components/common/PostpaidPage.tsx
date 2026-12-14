import { ReactNode } from 'react';

import { ConfigProvider, Flex } from 'antd';

import whitelabel from '@src/whitelabel';

const { primary, primaryHover } = whitelabel.colors;

const POSTPAID_THEME = {
    token: { colorLink: primary, colorLinkHover: primaryHover },
    components: {
        Steps: { colorPrimary: primary },
        Table: {
            headerBg: '#FAFAFA',
            headerColor: 'rgba(0,0,0,0.88)',
            headerSplitColor: 'rgba(0,0,0,0.06)',
            borderColor: '#F0F0F0',
            rowHoverBg: '#FAFAFA',
            fontWeightStrong: 600,
            cellPaddingBlock: 16,
            cellPaddingInline: 16,
            cellPaddingBlockMD: 16,
            cellPaddingInlineMD: 24,
            cellPaddingBlockSM: 12,
            cellPaddingInlineSM: 8,
            headerBorderRadius: 12,
        },
    },
};

export type PageWidth = 'wide' | 'standard' | 'narrow';

const WIDTH_CLASS: Record<PageWidth, string> = {
    wide: 'max-w-[1240px]',
    standard: 'max-w-[1120px]',
    narrow: 'max-w-[1040px]',
};

type PostpaidPageProps = {
    width?: PageWidth;
    className?: string;
    children: ReactNode;
};

const PostpaidPage = ({ width = 'standard', className = '', children }: PostpaidPageProps) => (
    <ConfigProvider theme={POSTPAID_THEME}>
        <Flex vertical gap={24} className={`mx-auto w-full ${WIDTH_CLASS[width]} ${className}`}>
            {children}
        </Flex>
    </ConfigProvider>
);

export default PostpaidPage;
