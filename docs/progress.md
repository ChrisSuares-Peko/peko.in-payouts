# Payouts prototype — setup progress

Scope: `src/domains/dashboard/Payouts` and its dependencies, un-hidden and made demo-ready.
Sidebar mode: `only-this-module` (Payouts only). Every change is tagged `PROTOTYPE-SETUP:`.

| Phase | Status | Notes |
|---|---|---|
| G — Git baseline, secrets, repo | done | Baseline `add4e08`. Firebase API key + AWS key id redacted. CI renamed `.disabled`. `origin` set, remote empty. |
| 0 — Resolve scope | done | Report delivered and confirmed. |
| 1 — Remove login, mock corporate user | done | |
| 2 — Un-hide Payouts, routes, sidebar, prototype nav | done | |
| 3 — Strip production integrations | done | |
| 4 — Tours and popups | done | |
| 5 — Sidebar icons | done | |
| 6 — Mobile navigation | done | no code change needed |
| 7 — Error boundary, data mode, NuPay mock | done | |
| 8 — Deployment | pending | |
| Final verification + push | pending | |

## Phase 1 — decisions
- `MOCK_AUTHENTICATED_USER` (loginSlice) is the only mock identity. `role: UserRole.CORPORATE`, `roleName: 'corporate'`, empty token.
- `userSlice.user` is derived from it (no `/walletDetails` call).
- `store.ts` `persistConfig.migrate` forces `auth = MOCK_AUTHENTICATED_USER` on every rehydration.
- API client: no token → request goes out unauthenticated (no logout); invalid-token responses don't log out; `triggerSessionExpired` is a no-op (idle timer can't end the demo).
- `servicesSlice` seeded with the full `staticCorporateServiceAccess` list; only Payouts (`vendor_payouts`) has `hasAccess: true`.
- RoleGuard only guards `/system-user/*` routes; not on the corporate path. CorporateAccessGuard passes `/payouts/**` (Payouts has no subServices, so the parent grant covers every child route).
- Payouts is not behind any subscription/plan check (`useSubscriptionCheck` is unused by Payouts), so nothing to seed there.

## Phase 2 — decisions
- Sidebar: no filter or SidebarData change needed. The live sidebar (`useNavData` → `generateCorporateData`) already renders only services with `hasAccess && !enableMoreService`; locked services are not drawn, "More Services" entry is commented out in the source. With the Phase 1 seed it shows exactly one entry: Payouts → `/payouts`. The mobile drawer (`SideBarModal`) uses the same `useNavData`.
- `/` → `/payouts` (replace). Scope check in the root `Router`: any path outside `/payouts` redirects to `/payouts` (other modules' routes stay registered).
- Routing kept as built (index → onboarding).
- Prototype-only routes: `/payouts/proto/onboarding` (PayoutOnboarding), `/payouts/proto/under-review` (PayoutUnderReview), `/payouts/proto/rejected` (PayoutRejected, sample reason).
- Floating Prototype nav (`src/prototype/PrototypeNav.tsx`, bottom-left, collapsible) mounted once in `App.tsx`.
- 'Add Bill' quick action route → `/payouts/bill-payout`. (Its click opens AddBillModal; the route was a fallback.)

## Phase 3 — decisions
- Removed: MoEngage loader (`src/moengage-init.ts`, import in `main.tsx`) and its web-push worker (`public/serviceworker.js`); MoEngage call sites in Sidebar, CustomHeader, handleLogout; FreshChat widget (`ChatService` render in CustomHeader) and its teardown in handleLogout; the commented CleverTap loader in `index.html`.
- Removed from the app root: Peko Connect `IncomingCallListener` (Firebase/Firestore call listener). Component code kept.
- Pusher (`useNotificationApi`, `useSubUserLogout`): no instance without `VITE_PUSHER_APPKEY` or without a session token.
- Left untouched (other modules, unreachable in the prototype): ~80 MoEngage `track_event` call sites, CleverTap/Cashfree/Paytm/Plural/Razorpay code inside other services, Firebase in Peko Connect. `src/moengage.d.ts` kept so that code still type-checks.
- No gtag/dataLayer anywhere. Cashfree/Paytm only appear as logo images in shared payment components; Payouts uses no payment gateway SDK.

## Phase 4 — decisions
- `userSlice` mock user: `productTour: { dashboard: false, payroll: false }` (true = show tour in this codebase).
- Payouts has no tours, welcome modals or "complete your setup" popups of its own.
- Privacy-policy gate: a PRIVACY_POLICY API response no longer opens the blocking modal when there is no token.
- Other global modals (OwnerCardholderProfileModal in the header) only open on explicit user action; left as is.

## Phase 5 — decisions
- Payouts sidebar icon: `src/assets/icons/VendorPayouts.svg` (16×15 nav glyph), set in the prototype service seed (`servicesSlice`) instead of editing the shared partner catalogue's cdn.peko.one URL.
- `NavIcon` local `ReactSVG` branch now gets `className="flex h-4 w-4 [&_svg]:h-full [&_svg]:w-full"` (react-svg 16.4.2 spreads non-own props, incl. className, onto its wrapper).
- No cdn.peko.one (or other remote) image URLs inside Payouts.

## Phase 6 — decisions
- No change needed. In this codebase `MobileHeader` already renders the hamburger for `role === UserRole.CORPORATE || role === UserRole.SYSTEM` (MobileHeader.tsx ~line 104). The `roleName !== 'corporate sub user'` check only gates the Peko Credits badge. The drawer (`SideBarModal`) uses the same `useNavData`, so it lists Payouts only. Verified at 375px in final verification.

## Phase 7 — decisions
- No `AppErrorBoundary` existed; added `src/prototype/AppErrorBoundary.tsx` (react-error-boundary, already a dependency). Wraps the whole tree in `main.tsx` (outside Provider/PersistGate/Router), shows the real message + stack.
- `src/prototype/slices/dataModeSlice.ts` (`'dummy' | 'empty'`, default `'dummy'`) and `src/prototype/slices/nupayStatusSlice.ts` (`SUCCESS | PENDING | FAILED | NOT_STARTED`, default `SUCCESS`); both in the store and in the persist whitelist.
- `DataModeToggle` (bottom-right) mounted once in `App.tsx`.
- NuPay switch lives in the Prototype nav. `useNupayMerchants` returns the switch's status shaped like the live response (no API call); live hook kept as `useNupayMerchantsLive`. `PayoutActivation` logic untouched; its route element is keyed by the status so a change re-runs its own status → screen logic. "Activation form / Under Review / Rejected" nav entries set NOT_STARTED / PENDING / FAILED and open `/payouts/onboarding`.

### Hooks that will need dummy data (Dummy/Empty aware)
Payouts (`src/domains/dashboard/Payouts/hooks`):
- Reads: `useDashBoardDetailsApi`, `useGetAllPayoutsApi`, `useGetBeneficiariesApi`, `useGetDomesticBankAccountsApi`, `useNupayWalletBalance`, `usePayoutStatusApi` (polling), `usePaymentLinkOnboarding` (status)
- Writes (fake success): `useAddBeneficiaryApi`, `useEditBeneficiaryApi`, `useDeleteBeneficiaryApi`, `useAddDomesticBankAccountApi`, `useEditDomesticBankAccountApi`, `useDeleteDomesticBankAccountApi`, `useSetPrimaryBankAccountApi`, `usePostRentBillApi`, `usePostOtherBillApi`, `usePostPayoutTransferApi`, `usePayInvoiceApi`, `useNupayOnboardingApi`, `usePaymentLinkOnboarding` (step saves)
- Files: `useExportPayoutsApi`, `useDownloadPayoutReceiptApi`
- Already mocked: `useNupayMerchants`
Outside Payouts, used by Payouts screens:
- Procure `useInvoice` (BillPayoutPage, InvoiceSelectionModal), Procure `useVendor` (VendorPaymentsDrawer), Procure `usePaymentLinkOnboarding` (BillPayoutPage), Procure `PayInvoiceModal` (pay call)
Shell (header/layout, every page):
- `useNotificationApi` (notifications list), `getAvailableRoles` (CustomHeader/MobileHeader), `useCardOnboardingState` (DashboardLayout), `useCompanyNameFallback`
