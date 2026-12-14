import { useEffect } from 'react';

import AntdConfig from './antd.config';
import PrivacyPolicyGate from './components/molecular/modals/PrivacyPolicyGate';
import useCustomNotification from './hooks/useCustomNotification';
import { useScrollToTop } from './hooks/useScrollToTop';
import DataModeToggle from './prototype/DataModeToggle';
import PrototypeNav from './prototype/PrototypeNav';
import Router from './routes/sections';
import { clearData } from './services/handleLogout';
import { adoptSavedSession, SESSION_TOKENS_MESSAGE } from './services/sessionTokens';
import { TAB_ID } from './utils/tabId';
import whitelabel from './whitelabel';

const applyBrandCssVariables = () => {
    const { colors } = whitelabel;
    const root = document.documentElement;

    root.style.setProperty('--primary-color', colors.primary);
    root.style.setProperty('--primary-rgb', colors.primaryRgb);
    root.style.setProperty('--primary-hover-color', colors.primaryHover);
    root.style.setProperty('--primary-active-color', colors.primaryActive);
    root.style.setProperty('--secondary-color', colors.secondary);
    root.style.setProperty('--secondary-rgb', colors.secondaryRgb);
    root.style.setProperty('--brand-surface-color', colors.surface);
    root.style.setProperty('--brand-surface-rgb', colors.surfaceRgb);
    root.style.setProperty('--brand-surface-soft-color', colors.surfaceSoft);
    root.style.setProperty('--brand-border-color', colors.border);
    root.style.setProperty('--brand-border-soft-color', colors.borderSoft);
    root.style.setProperty('--brand-muted-color', colors.muted);
    root.style.setProperty('--cta-color', colors.cta);
    root.style.setProperty('--cta-hover-color', colors.ctaHover);
    root.style.setProperty('--cta-active-color', colors.ctaActive);
};

applyBrandCssVariables();

function App() {
    useScrollToTop();
    const { contextHolder } = useCustomNotification();
    const authChannel = new BroadcastChannel('authChannel');

    useEffect(() => {
        const handleAuthBroadcast = (event: any) => {
            const message = event.data;
            if (message === 'logout') {
                clearData();
                return;
            }
            if (message?.type === SESSION_TOKENS_MESSAGE && message?.tabId !== TAB_ID) {
                adoptSavedSession();
                return;
            }
            // A login happened in another tab — reload so this tab adopts the new
            // session. Skip the tab that performed the login (it tags its own TAB_ID).
            const isLogin = message === 'login' || message?.type === 'login';
            if (isLogin && message?.tabId !== TAB_ID) {
                window.location.reload();
            }
        };

        authChannel.addEventListener('message', handleAuthBroadcast);

        return () => {
            authChannel.removeEventListener('message', handleAuthBroadcast);
        };
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);

    return (
        <AntdConfig>
            {contextHolder}
            <Router />
            <PrivacyPolicyGate />
            {/* PROTOTYPE-SETUP: floating demo navigation for every Payouts screen/state. */}
            <PrototypeNav />
            {/* PROTOTYPE-SETUP: Dummy/Empty demo data switch, mounted once. */}
            <DataModeToggle />
        </AntdConfig>
    );
}

export default App;
