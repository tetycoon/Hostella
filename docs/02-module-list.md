# 02 · Module List

Status key:
* **Built**: working UI wired to the service layer, running against the mock backend, which enforces the same rules the API must.
* **Simulated**: works only in mock mode and is clearly labelled in the UI.
* **Needs backend**: the UI and contract are ready, but the real behaviour depends on Spring Boot.

## Public website (`/`)

| Route | Module | Status |
|---|---|---|
| `/` | Home: hero ("Live Better. Feel at Home."), brand categories, featured spaces, how it works, enquiry CTA | Built |
| `/spaces` | Explore living spaces: filters (city, locality, category, sharing, budget, gender, amenities), URL state, pagination | Built |
| `/spaces/:slug` | Property detail: gallery, rooms and rent from the API, amenities, rules, landmarks, enquiry | Built |
| `/spaces/:slug/availability` | Bed availability by room and date (no personal data) | Built |
| `/about`, `/contact` | About; contact / enquiry form (creates a Sales lead) | Built |
| `/login`, `/register` | Sign in; resident registration | Built. Demo accounts in mock mode only. |

## Resident portal (`/portal`, role `CUSTOMER`)

| Route | Module | Status |
|---|---|---|
| `/portal` | Dashboard: active booking, dues, onboarding progress, open tickets | Built |
| `/portal/book` | 7-step booking wizard: property → room/bed → dates → details → documents → review → payment | Built. Payment: Simulated in mock mode; Needs backend (gateway). |
| `/portal/bookings`, `/:id` | Bookings, confirmation checks, cancellation request, receipts | Built |
| `/portal/payments` | Payments and receipts (receipts only for verified payments) | Built |
| `/portal/documents` | KYC uploads (not stored in the browser) | Built. Storage and virus scanning need the backend. |
| `/portal/check-in` | Customer Onboarding progress and welcome info | Built |
| `/portal/house-rules` | Rules of the booked property | Built |
| `/portal/support`, `/:id` | Tickets: raise, reply, feedback after resolution | Built |
| `/portal/feedback` | Ratings and reviews | Built |
| `/portal/renewals` | Renewal requests | Built. Terms are PD-14. |
| `/portal/profile` | Profile and emergency contact | Built |

## Admin dashboard (`/admin`, staff roles)

| Route | Module | Status |
|---|---|---|
| `/admin` | Overview: KPIs from API counts, queues needing action, charts | Built |
| `/admin/properties`, `/new`, `/:id`, `/:id/edit` | Property management: categories, rooms/beds, documents, sales-ready, archive | Built |
| `/admin/partner-onboarding`, `/:id` | Partner Onboarding CRM, 8 stages (board + table), qualification, assessment, commercials, agreement, convert to partner | Built |
| `/admin/partners`, `/:id` | Partner Relationship, 9 stages: profile, properties, availability, bookings, payouts, performance, escalations, review | Built |
| `/admin/sales`, `/:id` | Sales CRM, 9 stages (Kanban + table): assign, activities, match/present, visits, follow-ups, booking hand-off, outcomes | Built |
| `/admin/bookings`, `/new`, `/:id` | Bookings: bed-conflict validation, availability confirmation, re-allocation, cancellations, move-out, renewals | Built |
| `/admin/onboarding`, `/:id` | Customer Onboarding, 8 stages: KYC verify/reject, welcome info, check-in | Built |
| `/admin/support`, `/:id` | CRM tickets (Open / In Progress / Waiting / Resolved) across the 8 relationship stages, assign, escalate | Built |
| `/admin/customers` | Customer directory (no KYC files listed) | Built |
| `/admin/payments` | Payments: verification queue, outstanding, refunds/payouts, partner statements | Built. Verification by Finance with a reference. |
| `/admin/reports` | Reports with filters, charts and totals; CSV / Excel export | Built |
| `/admin/users` | Users & Roles: invite, edit, disable; live permissions matrix | Built. Invitation email needs the backend. |

## Partner portal (`/partner`, role `PARTNER_USER`)

| Route | Module | Status |
|---|---|---|
| `/partner` | Dashboard: occupancy, requests, statements, issues | Built |
| `/partner/properties`, `/:id` | Their properties (read-only listing data) | Built |
| `/partner/availability` | Bed availability updates (maintenance / blocked / available) | Built |
| `/partner/pricing` | Rent per room for new bookings | Built. The approval step is PD-19. |
| `/partner/bookings` | Booking requests: acknowledge or decline (resident shown as first name + initial) | Built |
| `/partner/statements` | Commission statements: approve or dispute | Built. The commission model is PD-06. |
| `/partner/performance` | Occupancy and revenue charts from the API | Built |
| `/partner/support` | Escalations to Hostella | Built |
| `/partner/agreements` | Agreements and renewal | Built |
| `/partner/profile` | Partner contacts | Built |

## Cross-cutting

| Module | Status |
|---|---|
| Authentication (in-memory token + refresh cookie), route and permission guards | Built. Needs backend (PD-15). |
| Notifications (bell, mark read) | Built. Push/email delivery needs the backend. |
| Global search (staff) | Built |
| Error, empty and loading states; 404; no-access page | Built |
| CSV / Excel export with formula-injection protection | Built |
| Component library (`src/components/ui`, `src/components/common`) | Built |

## Not built (out of scope or blocked by decisions)

* B2B contract and bulk-booking module (PD-12).
* Investor reporting (PD-13).
* SLA timers and an escalation matrix (PD-18).
* Real payment gateway, email/SMS delivery, file storage (backend).
