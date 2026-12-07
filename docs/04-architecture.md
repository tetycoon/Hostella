# 04 · Frontend Architecture

## Stack

| Concern | Choice |
|---|---|
| Build | Vite 8, TypeScript 5.9 (`strict`, `noUnusedLocals`) |
| UI | React 19, Tailwind CSS v4 (`@theme` tokens in `src/index.css`), hand-written shadcn-style components on Radix primitives, Lucide icons |
| Routing | React Router 7 (data router, lazy-loaded route modules) |
| Server state | TanStack Query 5 |
| Forms | React Hook Form + Zod 4 (`@hookform/resolvers`) |
| Charts | Recharts 3 |
| HTTP | Axios (one instance, auth and refresh interceptors) |
| Tests | Vitest (unit, mock-backend integration, jsdom route smoke test) |

## Folder structure

```
src/
  app/            App shell: QueryClient, AuthProvider, Router, Toaster
  routes/         Route tree (router.tsx), guards, route smoke test
  layouts/        PublicLayout, DashboardLayout (sidebar, search, notifications), navigation config
  pages/
    public/       Home, Explore, Property detail, Availability, About, Contact, Login, Register, status pages
    portal/       Resident portal (dashboard, booking wizard, bookings, payments, documents, …)
    admin/        Admin dashboard modules (properties, partner onboarding, partners, sales, bookings,
                  onboarding, support, customers, payments, reports, users)
    partner/      Partner portal
  features/       Feature logic reused across pages: query hooks, feature components
    auth/ properties/ bookings/ payments/ sales/ partnerOnboarding/ partners/ onboarding/
    support/ customers/ users/ analytics/ pipeline/ public/
  components/
    ui/           Design-system primitives (Button, Input, Dialog, Tabs, Table, Badge, …)
    common/       Composite components (DataTable, PageHeader, StageStepper/StagePanel/StageBoard,
                  StatCard, EmptyState/ErrorState/Skeletons, ExportMenu, ConfirmDialog, …)
  services/
    contracts.ts  TypeScript interfaces for every service (the frontend's API boundary)
    api/          REST implementation (Axios) → Spring Boot
    mock/         Development implementation enforcing the same business rules in memory
    auth/         In-memory access-token store
    index.ts      initServices() + `api` proxy (switches mock / REST)
    queryKeys.ts  TanStack Query key roots
  mocks/          Seed data (deterministic, relative to today) and the in-memory DB
  config/         env, permissions matrix, process definitions (from the Service Architecture deck), catalog labels
  schemas/        Zod schemas for forms
  types/          Domain models (shared by REST, mock and UI)
  utils/          Booking integrity rules, formatting, CSV/Excel export, cn()
  hooks/          useUrlState (filters in the URL), useAction (mutation + toast + invalidate), useDebounce
```

## Data flow

```
Page ──► feature query hook (TanStack Query) ──► api.<service>.<method>() ──► services/index.ts proxy
                                                                         ├─► services/api  (REST, VITE_USE_MOCKS=false)
                                                                         └─► services/mock (in-memory, VITE_USE_MOCKS=true)
```

* **One contract, two implementations.** `services/contracts.ts` defines `Services`. `restServices` and `mockServices` both implement it, so pages cannot tell them apart. Switching is one environment variable.
* The mock is loaded with a **dynamic import**, so it is not in the main bundle. With `VITE_USE_MOCKS=false` it is never fetched.
* The mock simulates the backend faithfully: the same validation messages, 400/403/404/409 errors, stage gates, ownership scoping, latency (`VITE_MOCK_LATENCY_MS`) and response cloning. UI behaviour against the mock therefore predicts behaviour against the real API.
* **Mutations** go through `useAction(fn, { success, invalidate })`. It shows a success toast, shows server error messages as given, and invalidates the affected query roots.
* **List state** (search, filters, sort, page, tab, view) lives in the URL via `useUrlState`, so views can be shared and survive a reload.
* **Tables** (`DataTable`) sort and paginate on the server (`sort=field,dir`, `page`, `size`), and render as cards below `md` so pages never overflow horizontally.

## Process engine

`src/config/processes.ts` transcribes the five processes from the Service Architecture deck: stages, documents/tools, method/checkpoint and checklist items. They drive:

* `StageStepper`: progress across stages.
* `StagePanel`: the selected stage's tools, checkpoint (*Proposed* badge where the deck text was missing; see PD-03) and checklist.
* `StageWorkspace` (`features/pipeline`): stepper + panel + "Complete & move to next" (disabled until the checklist is done; the server re-checks) + "Back to previous".
* `StageBoard`: Kanban board grouped by stage. Cards link to the detail page, because moves must respect checkpoints. Drag-and-drop was deliberately not used.

| Process | Kind | Records | Pages |
|---|---|---|---|
| Partner Onboarding (8) | Process | `PartnerLead` | `/admin/partner-onboarding` |
| Sales Funnel (9) | Funnel | `Lead` | `/admin/sales` |
| Customer Onboarding (8) | Process | `OnboardingCase` | `/admin/onboarding`, resident "Check-in info" |
| Customer Relationship (8) | Life cycle | `Ticket` | `/admin/support`, resident "Support" |
| Partner Relationship (9) | Life cycle | `Partner.relationshipStages` | `/admin/partners/:id` |

## Integrity rules

`src/utils/bookingRules.ts` holds the business rules the UI relies on, with unit tests:

* `findBedConflicts` / `rangesOverlap`: half-open date-range overlap per bed, using only bed-holding statuses.
* `deriveBookingStatus`: `CONFIRMED` only when availability is confirmed **and** the payment is `VERIFIED`.
* `canDownloadReceipt`: only verified incoming payments that have a receipt number.

The mock backend calls these rules. The real backend must implement them independently (see `05-api-contract.md` §4).

## Payment honesty

* The resident's "pay" step calls `payments.initiate`. In production the user is redirected to the gateway's `checkoutUrl`.
* In mock mode a clearly labelled **Gateway simulator (development)** panel replaces the redirect. "Simulate completed payment" sets `AWAITING_VERIFICATION`, never `VERIFIED`. Simulated payments carry `simulated: true` and show a *Simulated* badge everywhere.
* Only Finance (`VerifyPaymentButton`, which needs a reference) or a backend gateway webhook can verify a payment. Receipts appear only after verification.
* The confirmation screen says **"Booking request received"** unless the server reports `CONFIRMED`.

## Security posture (frontend side)

* The access token lives **in memory only** (`services/auth/tokenStore.ts`). The session is restored through the backend's httpOnly refresh cookie (`/auth/refresh`). No tokens or passwords in localStorage or sessionStorage.
* Mock mode only keeps the demo user's **id** in sessionStorage, so a reload keeps you signed in during development. Passwords are not checked or stored. The login page labels this.
* KYC uploads are sent straight to the API as `multipart/form-data`. Files are never written to browser storage. Size and type are pre-checked on the client, and the server must re-validate.
* Role checks (`RequireAuth`, `RequirePermission`, `Can`, `useAuth().can`) only shape the UI. The backend enforces access.
* CSV export neutralises spreadsheet formula injection (`=`, `+`, `-`, `@` prefixes).
* No API secrets in the frontend. Every `VITE_*` variable is public by definition.
* Personal data is minimised: partner booking lists show first name + last initial; staff customer lists show no KYC files; Wi-Fi passwords are deliberately not stored in welcome info.

## Performance

* Every page is a lazy route chunk. Recharts is split into its own chunk and loaded only on chart pages.
* TanStack Query caching (`staleTime` 30 s), `keepPreviousData` for paginated lists, and debounced search.
* Images use `loading="lazy"` with fixed aspect boxes, so the layout does not shift.

## Accessibility

* Semantic headings (one `h1` per page), labelled form controls (`Field` + `fieldA11y` wire `aria-invalid` and `aria-describedby`), `role="alert"` on errors.
* Radix primitives provide focus management and keyboard support for dialogs, menus and tabs.
* Visible focus rings, colour contrast from the brand palette, and status conveyed by text as well as colour.
