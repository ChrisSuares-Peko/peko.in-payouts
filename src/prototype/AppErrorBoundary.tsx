// PROTOTYPE-SETUP: app-wide safety net for the demo. Wraps everything (store, router, layout, header),
// so a render error shows the real message instead of a blank screen. Store-free on purpose: it must
// still render if the store or router is what failed.
import { ReactNode } from 'react';

import { ErrorBoundary, FallbackProps } from 'react-error-boundary';

const ErrorScreen = ({ error, resetErrorBoundary }: FallbackProps) => {
    const message = error instanceof Error ? error.message : String(error);
    const stack = error instanceof Error ? error.stack : undefined;

    return (
        <div
            role="alert"
            style={{
                fontFamily: 'Roboto, system-ui, sans-serif',
                maxWidth: 760,
                margin: '64px auto',
                padding: 24,
                border: '1px solid #FCA5A5',
                borderRadius: 12,
                background: '#FEF2F2',
                color: '#7F1D1D',
            }}
        >
            <h2 style={{ margin: '0 0 8px', fontSize: 20 }}>Something broke in the prototype</h2>
            <p style={{ margin: '0 0 16px', fontSize: 15, fontWeight: 600 }}>{message}</p>
            {stack && (
                <pre
                    style={{
                        whiteSpace: 'pre-wrap',
                        fontSize: 12,
                        maxHeight: 280,
                        overflow: 'auto',
                        background: '#fff',
                        padding: 12,
                        borderRadius: 8,
                        border: '1px solid #FECACA',
                    }}
                >
                    {stack}
                </pre>
            )}
            <div style={{ display: 'flex', gap: 8, marginTop: 16 }}>
                <button type="button" onClick={resetErrorBoundary}>
                    Try again
                </button>
                <button
                    type="button"
                    onClick={() => {
                        window.location.href = '/payouts';
                    }}
                >
                    Back to Payouts
                </button>
            </div>
        </div>
    );
};

const AppErrorBoundary = ({ children }: { children: ReactNode }) => (
    <ErrorBoundary
        FallbackComponent={ErrorScreen}
        onError={(error, info) => console.error('[prototype] render error', error, info)}
    >
        {children}
    </ErrorBoundary>
);

export default AppErrorBoundary;
