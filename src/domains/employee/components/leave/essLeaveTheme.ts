import { ThemeConfig } from 'antd';

import whitelabel from '@src/whitelabel';

// ESS → Leave screens only, as in the prototype: rounded corners (buttons 6px, inputs and
// cards 8px), 36px controls, pill-shaped status tags, and links / selected tabs / primary
// buttons in the brand colour of the active white-label (not antd's default blue).
// The app theme stays unchanged everywhere else.
const RADIUS = { control: 6, input: 8, card: 8 };

export const ESS_LEAVE_THEME: ThemeConfig = {
    token: {
        colorPrimary: whitelabel.colors.primary,
        colorLink: whitelabel.colors.primary,
        colorLinkHover: whitelabel.colors.primary,
        borderRadius: RADIUS.control,
        borderRadiusSM: 4,
        borderRadiusLG: RADIUS.card,
        controlHeight: 36,
    },
    components: {
        Button: {
            borderRadius: RADIUS.control,
            borderRadiusLG: RADIUS.control,
            primaryShadow: 'none',
            defaultShadow: 'none',
            dangerShadow: 'none',
            fontWeight: 500,
        },
        Input: { borderRadius: RADIUS.input, borderRadiusLG: RADIUS.input },
        Select: { borderRadius: RADIUS.input, borderRadiusLG: RADIUS.input },
        DatePicker: { borderRadius: RADIUS.input, borderRadiusLG: RADIUS.input },
        Radio: { borderRadius: RADIUS.control, buttonCheckedBg: whitelabel.colors.surface },
        Card: { borderRadiusLG: RADIUS.card },
        Modal: { borderRadiusLG: RADIUS.card },
        Table: { headerBorderRadius: RADIUS.card },
        Tag: { borderRadiusSM: 999 },
        Alert: { borderRadiusLG: RADIUS.card },
    },
};
