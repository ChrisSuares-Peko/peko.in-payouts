import { ConfigProvider } from 'antd';
import { Outlet } from 'react-router-dom';

import whitelabel from '@src/whitelabel';

// Invoicing buttons use the brand's lightRed (Peko #FF4F4F): outlined buttons match the
// "Activate Now" style, danger buttons drop antd's #ff4d4f. Scoped to Button only.
const accent = whitelabel.legacyColors?.lightRed ?? whitelabel.colors.primary;

const InvoiceThemeProvider = () => (
    <ConfigProvider
        theme={{
            components: {
                Button: {
                    colorError: accent,
                    defaultBg: '#fff',
                    defaultColor: accent,
                    defaultBorderColor: accent,
                    defaultHoverBg: '#fff',
                    defaultHoverColor: accent,
                    defaultHoverBorderColor: accent,
                    defaultActiveBg: '#fff',
                    defaultActiveColor: accent,
                    defaultActiveBorderColor: accent,
                },
            },
        }}
    >
        <Outlet />
    </ConfigProvider>
);

export default InvoiceThemeProvider;
