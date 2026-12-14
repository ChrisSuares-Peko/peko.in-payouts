// PROTOTYPE-SETUP: floating "Prototype nav" for the Payouts demo. Jumps straight to every Payouts screen
// and state, including the ones the normal flow hides, and holds the NuPay status switch that drives
// the activation flow. Prototype-only; not part of the product UI.
import { useState } from 'react';

import { CompassOutlined, DownOutlined } from '@ant-design/icons';
import { Segmented } from 'antd';
import { useLocation, useNavigate } from 'react-router-dom';

import { useAppDispatch, useAppSelector } from '@src/hooks/store';

import {
    PROTOTYPE_NUPAY_STATUSES,
    PrototypeNupayStatus,
    setPrototypeNupayStatus,
} from './slices/nupayStatusSlice';

const ONBOARDING_ROUTE = '/payouts/onboarding';

type NavLink = {
    label: string;
    to: string;
    hint?: string;
    // Screens reached through the live activation flow set the NuPay status that leads to them.
    status?: PrototypeNupayStatus;
};

const FLOW_SCREENS: NavLink[] = [
    { label: 'Activation form', to: ONBOARDING_ROUTE, status: 'NOT_STARTED', hint: 'NuPay: NOT_STARTED' },
    { label: 'Under Review', to: ONBOARDING_ROUTE, status: 'PENDING', hint: 'NuPay: PENDING' },
    { label: 'Rejected', to: ONBOARDING_ROUTE, status: 'FAILED', hint: 'NuPay: FAILED' },
    { label: 'Dashboard', to: '/payouts/dashboard' },
    { label: 'Bill Payout', to: '/payouts/bill-payout' },
    { label: 'All Payouts', to: '/payouts/all-payouts' },
];

const UNROUTED_PAGES: NavLink[] = [
    { label: 'Onboarding intro', to: '/payouts/proto/onboarding', hint: 'PayoutOnboarding.tsx' },
    { label: 'Under Review page', to: '/payouts/proto/under-review', hint: 'PayoutUnderReview.tsx' },
    { label: 'Rejected page', to: '/payouts/proto/rejected', hint: 'PayoutRejected.tsx' },
];

const STATUS_LABELS: Record<PrototypeNupayStatus, string> = {
    SUCCESS: 'Success',
    PENDING: 'Pending',
    FAILED: 'Failed',
    NOT_STARTED: 'Not started',
};

const PrototypeNav = () => {
    const [open, setOpen] = useState(false);
    const navigate = useNavigate();
    const { pathname } = useLocation();
    const dispatch = useAppDispatch();
    const nupayStatus = useAppSelector(state => state.reducer.prototypeNupayStatus.status);

    const goTo = (link: NavLink) => {
        if (link.status) dispatch(setPrototypeNupayStatus(link.status));
        navigate(link.to);
    };

    const changeStatus = (status: PrototypeNupayStatus) => {
        dispatch(setPrototypeNupayStatus(status));
        // Let PayoutActivation route the new status (SUCCESS lands on the dashboard).
        navigate(ONBOARDING_ROUTE);
    };

    const renderLink = (link: NavLink) => {
        const active =
            pathname === link.to && (!link.status || link.status === nupayStatus);
        return (
            <li key={`${link.label}-${link.to}`}>
                <button
                    type="button"
                    onClick={() => goTo(link)}
                    className={`flex w-full cursor-pointer flex-col rounded-lg border-0 px-3 py-1 text-left ${
                        active ? 'bg-gray-100 font-semibold' : 'bg-transparent hover:bg-gray-50'
                    }`}
                >
                    <span className="text-gray-900">{link.label}</span>
                    {link.hint && <span className="text-[11px] text-gray-500">{link.hint}</span>}
                </button>
            </li>
        );
    };

    return (
        <div className="fixed bottom-4 left-4 z-[999] text-[13px]" data-prototype-nav>
            {open ? (
                <div className="max-h-[80vh] w-[260px] overflow-y-auto rounded-xl border border-solid border-gray-200 bg-white shadow-lg">
                    <button
                        type="button"
                        onClick={() => setOpen(false)}
                        className="sticky top-0 flex w-full cursor-pointer items-center justify-between rounded-t-xl border-0 bg-gray-900 px-3 py-2 text-left text-[12px] font-semibold uppercase tracking-wide text-white"
                    >
                        <span>Prototype nav</span>
                        <DownOutlined />
                    </button>

                    <div className="px-3 pb-1 pt-2">
                        <div className="mb-1 text-[11px] font-semibold uppercase text-gray-500">
                            NuPay status
                        </div>
                        <Segmented<PrototypeNupayStatus>
                            size="small"
                            block
                            value={nupayStatus}
                            onChange={changeStatus}
                            options={PROTOTYPE_NUPAY_STATUSES.map(status => ({
                                label: STATUS_LABELS[status],
                                value: status,
                            }))}
                            className="[&_.ant-segmented-item-label]:!px-1 [&_.ant-segmented-item-label]:!text-[11px]"
                        />
                    </div>

                    <div className="px-3 pt-2 text-[11px] font-semibold uppercase text-gray-500">
                        Screens
                    </div>
                    <ul className="m-0 list-none p-1">{FLOW_SCREENS.map(renderLink)}</ul>

                    <div className="px-3 text-[11px] font-semibold uppercase text-gray-500">
                        Unrouted pages
                    </div>
                    <ul className="m-0 list-none p-1">{UNROUTED_PAGES.map(renderLink)}</ul>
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
