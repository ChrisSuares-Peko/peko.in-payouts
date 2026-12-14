import { ThemeConfig } from 'antd';

import whitelabel from '@src/whitelabel';

// Leave settings screens only (leave type drawer, Configuration): rounded choice buttons with
// a light brand tint on the selected one, and tighter drawer padding, as in the prototype.
// The app theme uses 2px corners and 40px padding, which stays unchanged everywhere else.
export const LEAVE_SETTINGS_THEME: ThemeConfig = {
    components: {
        Radio: { borderRadius: 6, buttonCheckedBg: whitelabel.colors.surface },
        Drawer: { paddingLG: 24 },
        Card: { borderRadiusLG: 8 },
    },
};
