// PROTOTYPE-SETUP: floating "Prototype nav" for the Payouts demo. Jumps straight to every Payouts screen
// and state, including the ones the normal flow hides. Prototype-only; not part of the product UI.
import { useState } from 'react';

import { CompassOutlined, DownOutlined } from '@ant-design/icons';
import { useLocation, useNavigate } from 'react-router-dom';

type NavLink = { label: string; to: string; hint?: string };

const SCREENS: NavLink[] = [
    { label: 'Activation (live flow)', to: '/payouts/onboarding', hint: 'routes by NuPay status' },
    { label: 'Onboarding intro', to: '/payouts/proto/onboarding', hint: 'unrouted page' },
    { label: 'Under Review', to: '/payouts/proto/under-review', hint: 'unrouted page' },
    { label: 'Rejected', to: '/payouts/proto/rejected', hint: 'unrouted page' },
    { label: 'Dashboard', to: '/payouts/dashboard' },
    { label: 'Bill Payout', to: '/payouts/bill-payout' },
    { label: 'All Payouts', to: '/payouts/all-payouts' },
];

const PrototypeNav = () => {
    const [open, setOpen] = useState(false);
    const navigate = useNavigate();
    const { pathname } = useLocation();

    return (
        <div className="fixed bottom-4 left-4 z-[999] text-[13px]" data-prototype-nav>
            {open ? (
                <div className="w-[240px] rounded-xl border border-solid border-gray-200 bg-white shadow-lg">
                    <button
                        type="button"
                        onClick={() => setOpen(false)}
                        className="flex w-full cursor-pointer items-center justify-between rounded-t-xl border-0 bg-gray-900 px-3 py-2 text-left text-[12px] font-semibold uppercase tracking-wide text-white"
                    >
                        <span>Prototype nav</span>
                        <DownOutlined />
                    </button>
                    <ul className="m-0 list-none p-1">
                        {SCREENS.map(link => {
                            const active = pathname === link.to;
                            return (
                                <li key={link.to}>
                                    <button
                                        type="button"
                                        onClick={() => navigate(link.to)}
                                        className={`flex w-full cursor-pointer flex-col rounded-lg border-0 px-3 py-1.5 text-left ${
                                            active ? 'bg-gray-100 font-semibold' : 'bg-transparent hover:bg-gray-50'
                                        }`}
                                    >
                                        <span className="text-gray-900">{link.label}</span>
                                        {link.hint && (
                                            <span className="text-[11px] text-gray-500">{link.hint}</span>
                                        )}
                                    </button>
                                </li>
                            );
                        })}
                    </ul>
                </div>
            ) : (
                <button
                    type="button"
                    onClick={() => setOpen(true)}
                    className="flex cursor-pointer items-center gap-2 rounded-full border-0 bg-gray-900 px-3 py-2 text-[12px] font-semibold text-white shadow-lg"
                    aria-label="Open prototype nav"
                >
                    <CompassOutlined />
                    Prototype nav
                </button>
            )}
        </div>
    );
};

export default PrototypeNav;
