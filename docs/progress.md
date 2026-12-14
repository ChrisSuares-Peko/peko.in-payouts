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
| 8 — Deployment | done | |
| Final verification + push | done | 39/39 browser checks, with .env.production and with a blank env |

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
- Firebase Auth stubbed: `firebaseConfig.ts` skips `getAuth()` when the (redacted) API key is empty. It threw `auth/invalid-api-key` at import time via the eagerly imported login hook and blanked the app before React rendered (found in final verification).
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

## Phase 8 — decisions
- `vercel.json`: SPA rewrite of every path to `/index.html`. (JSON can't carry a PROTOTYPE-SETUP comment; recorded here.)
- `package.json`: `build` = `node --max-old-space-size=7168 ./node_modules/.bin/vite build` (was 6144); `build:windows` = `node --max-old-space-size=7168 ./node_modules/vite/bin/vite.js build` (was `set NODE_OPTIONS=…4096 && vite build`). Heap size lives in the script itself. (JSON; recorded here.)
- `vite.config.mts`: `reportCompressedSize: false` is inside `build` (no change). No `outDir` override → output is `dist`.
- Blank-env fixes:
  - `VITE_PUSHER_APPKEY` was a template literal, so a missing key became the truthy string "undefined" and slipped past the Phase 3 guard. Now `|| ''`.
  - API client: with no token the request is cancelled instead of sent (offline prototype). Locally it would have hit Peko's backend unauthenticated; on Vercel `SERVER_URL` is "undefined/api/v1" and the SPA rewrite would return index.html with 200, handing HTML to every hook as data. Hooks see a normal network failure and fall back to empty/false.
- `import.meta.env` variables if blank on Vercel (none required for the prototype):
  - `VITE_SERVER_URL` → `SERVER_URL` = "undefined/api/v1" (harmless now: no request is sent without a token).
  - `VITE_PUSHER_APPKEY` → fixed above.
  - `VITE_ENV` → "undefined" (≠ 'production', so dev-only CtrlPay routes register; unreachable in the prototype).
  - Template-literal strings that become "undefined" but are only used by unreachable modules: `VITE_LEAN_APP_TOKEN`, `VITE_PAYMENT_SUCCESS_URL`, `VITE_PAYMENT_FAILURE_URL`, `VITE_PLURAL_GATEWAY_VISIBLE`, `VITE_PAYTM_MID`, `VITE_PAYTM_JS_Checkout_URL`, `VITE_FRONTEND_BASE_URL`, `VITE_USD_TO_INR`, `VITE_MOENGAGE_*`, `VITE_CALENDLY_URL`.
  - Safe defaults already: `VITE_PARTNER_*`, `VITE_SSO_LOGIN_ENABLED`, `VITE_PEKO_COMMERCE_STORE_DOMAIN`, `VITE_ASSETS_BASE_URL`, `VITE_POSTPAID_*`, `VITE_USD_TO_AED`, `VITE_WIDGET_SCRIPT`, `VITE_SKIP_TURBO_SUBSCRIPTION_GATE`.
- 15 largest dependencies Payouts never imports (node_modules size; nothing removed): react-icons 83.0 MB, pdfjs-dist 35.6, emoji-picker-react 32.7, firebase 24.9, exceljs 21.5, pdf-lib 18.6, libphonenumber-js 8.0, @reduxjs/toolkit 6.0*, pusher-js 5.8, recharts 4.5, react-dom 4.3*, moment 4.1, leaflet 3.6, @toast-ui/react-calendar 3.1, @remix-run/router 2.6*. (*app-shell infrastructure, needed even though Payouts doesn't import it directly.) Payouts itself imports only antd, @ant-design/icons, react, react-router-dom, react-redux, dayjs, formik, yup, react-svg.

## Final verification
- `yarn type-check` ✔, `yarn build:windows` ✔ (chunk-size warnings only).
- Browser checks (system Chrome via playwright-core, against `yarn preview`): 39/39 pass, both on the normal build and on a blank-env build (simulates Vercel).
  - `/` → `/payouts/dashboard` (NuPay SUCCESS), no login, no tour, no console errors, sidebar = [Payouts]. Only external requests: Google Fonts + toast-ui calendar CSS (from index.html).
  - NuPay PENDING / FAILED / NOT_STARTED → Under Review / Rejected / Activation form; SUCCESS → dashboard.
  - Pages: dashboard, bill-payout, all-payouts, proto/onboarding, proto/under-review, proto/rejected.
  - Overlays opened: Add Bill (+ Bill Payout / Rent / Vendor Payments / Other Payments), Add Beneficiary, Manage Beneficiaries, Manage Bank Accounts → Virtual Accounts → Virtual Account Details.
  - Not reachable without data (need the dummy data from Phase 7's list): Invoice selection → Payment Details → Payout Success, Make Payout, Load Funds.
  - Deep reload `/payouts/all-payouts` → 200. Stale localStorage (old token, system_user, sub user, privacy flag) → same clean landing.
  - 375px: no horizontal overflow, hamburger opens drawer with Payouts only, nav icons 16×16 (desktop too).
  - Dummy/Empty and NuPay switch persist across reload.
