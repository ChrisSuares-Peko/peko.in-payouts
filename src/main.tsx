/* eslint-disable import/order */
import React, { Suspense } from 'react';

import { Skeleton } from 'antd';
import ReactDOM from 'react-dom/client';
import { Provider } from 'react-redux';
import { BrowserRouter } from 'react-router-dom';
import { PersistGate } from 'redux-persist/integration/react';

import { persistor, store } from '@store/store';

import App from './App';
import AppErrorBoundary from './prototype/AppErrorBoundary';
import './index.css';
import { handleLogout } from './services/handleLogout';
// PROTOTYPE-SETUP: MoEngage loader ('./moengage-init') removed; with no app id it never defined
// window.Moengage and every bare `Moengage?.x` call then threw (blank screen).

window.addEventListener('vite:preloadError', (event: any) => {
    console.error('Vite preload error:', event);
    if (
        event.payload &&
        event.payload.message.includes('Failed to fetch dynamically imported module')
    ) {
        handleLogout();
    }
    // window.location.reload(); // Refresh the page in case of preload error
});

// PROTOTYPE-SETUP: Peko Connect's IncomingCallListener (Firebase/Firestore call listener) no longer
// wraps the app. It initialises Firebase with Peko's project at import time (API key redacted in this
// public repo) and listens for calls, which is Peko infrastructure the Payouts demo doesn't use.
const Main = () => (
    <BrowserRouter>
        <Suspense fallback={<Skeleton />}>
            <App />
        </Suspense>
    </BrowserRouter>
);

// PROTOTYPE-SETUP: the error boundary wraps the whole app (store, router, layout, header), not just
// the route outlet, and shows the real error message.
ReactDOM.createRoot(document.getElementById('root')!).render(
    <AppErrorBoundary>
        <Provider store={store}>
            <PersistGate loading={null} persistor={persistor}>
                <Main />
            </PersistGate>
        </Provider>
    </AppErrorBoundary>
);
