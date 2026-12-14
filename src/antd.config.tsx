import { ConfigProvider, theme } from 'antd';

import whitelabel from '@src/whitelabel';

const { colors: brand } = whitelabel;

// Right drawers float inset with all corners rounded on every screen size, as AE Turbo (34586).
const RIGHT_DRAWER_WRAPPER = [
    '[.ant-drawer-right_&]:!top-4',
    '[.ant-drawer-right_&]:!bottom-4',
    '[.ant-drawer-right_&]:!right-4',
    '[.ant-drawer-right_&]:max-w-[calc(100vw-32px)]',
    '[.ant-drawer-right_&]:overflow-hidden',
    '[.ant-drawer-right_&]:rounded-[22px]',
    '[.ant-drawer-right_&]:!shadow-[0_1.44px_15.87px_rgba(0,0,0,0.06)]',
].join(' ');

function AntdConfig({ children }: any) {
    const { defaultAlgorithm } = theme;

    return (
        <ConfigProvider
            drawer={{ classNames: { wrapper: RIGHT_DRAWER_WRAPPER } }}
            theme={{
                token: {
                    colorPrimary: brand.primary,
                    colorText: '#121212',
                    controlHeight: 36,
                    controlHeightLG: 40,
                    paddingLG: 40,
                    borderRadiusSM: 2,
                    borderRadiusLG: 4,
                    borderRadius: 2,
                },
                algorithm: defaultAlgorithm,
                components: {
                    Menu: {
                        itemSelectedBg: brand.surface,
                        itemSelectedColor: brand.primary,
                        activeBarBorderWidth: 0,
                        // itemHoverBg: 'transparent',
                        itemColor: '#7b7b7b',
                        dangerItemColor: brand.cta,
                        dangerItemHoverColor: brand.ctaHover,
                        dangerItemSelectedColor: brand.cta,
                        dangerItemActiveBg: brand.surface,
                        dangerItemSelectedBg: brand.surface,
                    },
                    Typography: {
                        titleMarginBottom: 0,
                        titleMarginTop: 0,
                        fontFamily: 'Roboto',
                    },
                    Card: {
                        paddingLG: 25,
                    },
                    Divider: {
                        marginLG: 10,
                    },
                    Carousel: {
                        dotActiveWidth: 10,
                        dotWidth: 10,
                        dotHeight: 10,
                        borderRadius: 999,
                    },
                    Badge: {
                        colorError: brand.cta,
                        colorErrorHover: brand.ctaHover,
                    },
                    Progress: {
                        colorError: brand.cta,
                    },
                    Result: {
                        colorError: brand.cta,
                    },
                    Form: {
                        labelRequiredMarkColor: brand.cta,
                    },
                    Button: {
                        algorithm: true,
                        colorPrimary: brand.cta,
                        colorPrimaryHover: brand.ctaHover,
                        colorPrimaryActive: brand.ctaActive,
                        borderRadiusSM: 3,
                        borderRadiusLG: 6,
                        borderRadius: 6,
                        colorError: brand.cta,
                        colorErrorHover: brand.ctaHover,
                        colorErrorActive: brand.ctaActive,
                        colorErrorBorder: brand.cta,
                        colorErrorBorderHover: brand.ctaHover,
                        colorErrorBg: brand.surface,
                        defaultHoverColor: brand.primaryHover,
                        defaultHoverBorderColor: brand.primaryHover,
                        defaultActiveColor: brand.primaryActive,
                        defaultActiveBorderColor: brand.primaryActive,
                    },
                    Input: {
                        borderRadiusSM: 2,
                        borderRadiusLG: 6,
                        borderRadius: 6,
                    },
                    Select: {
                        borderRadiusSM: 2,
                        borderRadiusLG: 6,
                        borderRadius: 6,
                    },
                    Checkbox: {
                        borderRadiusSM: 2,
                        borderRadiusLG: 6,
                        borderRadius: 6,
                    },
                    DatePicker: {
                        borderRadiusSM: 2,
                        borderRadiusLG: 6,
                        borderRadius: 6,
                    },
                    InputNumber: {
                        handleVisible: true,
                        borderRadiusSM: 2,
                        borderRadiusLG: 6,
                        borderRadius: 6,
                    },
                    Steps: {
                        colorPrimary: '#26A411',
                        dotSize: 20,
                        lineHeight: 2,
                    },
                    Tour: {
                        colorPrimary: '#162D39',
                    },
                },
            }}
        >
            {children}
        </ConfigProvider>
    );
}

export default AntdConfig;
