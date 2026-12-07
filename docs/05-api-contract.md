# 05 · REST API Contract (frontend ↔ Spring Boot)

This is the contract the frontend is built against. The REST client is in `src/services/api/*.api.ts`. The TypeScript models in `src/types/*.ts` are the request and response shapes. The development mock (`src/services/mock`) applies the same rules as described here, so the UI behaves the same once the real backend is connected.

> Anything marked **(PD-xx)** depends on a pending business decision. See `01-requirements-analysis.md` §6.

---

## 1. Conventions

| Topic | Rule |
|---|---|
| Base URL | `VITE_API_BASE_URL`, e.g. `https://api.hostella.in/api/v1`. All paths below are relative to it. |
| Format | JSON (`application/json`, UTF-8). File uploads use `multipart/form-data`. Receipts are returned as a binary download. |
| IDs | Opaque strings. The frontend never parses them. |
| Dates | ISO-8601. Dates as `yyyy-MM-dd`; timestamps as UTC `yyyy-MM-ddTHH:mm:ss.SSSZ`. |
| Money | Whole Indian Rupees as a JSON number (`13500`). No floats, no currency symbols. |
| Enums | UPPER_SNAKE strings exactly as in `src/types`, e.g. `PENDING_AVAILABILITY`. |
| Paging | Query `page` (0-based), `size`, `sort=field,asc\|desc`. The response is the **page envelope** below. |
| Search | Query `q`: free text, case-insensitive, matched across the fields listed per endpoint. |
| Arrays in query | Repeated keys: `amenities=Wi-Fi&amenities=Laundry`. Spring binds these natively. |
| Nulls | Optional fields may be omitted or `null`. |

**Page envelope** (`Page<T>`)
```json
{ "content": [ ... ], "page": 0, "size": 20, "totalElements": 134, "totalPages": 7 }
```

**Error body** (`ApiErrorBody`), on every 4xx/5xx
```json
{
  "timestamp": "2026-12-07T10:15:00.000Z",
  "status": 409,
  "error": "Conflict",
  "code": "BED_CONFLICT",
  "message": "This bed was just booked for an overlapping period. Please pick another bed.",
  "path": "/bookings",
  "fieldErrors": [{ "field": "moveInDate", "message": "Move-in date cannot be in the past." }]
}
```
The UI shows `message` to the user exactly as sent, so write it for an end user. `fieldErrors` is used for form validation (400).

| Status | Meaning in the UI |
|---|---|
| 400 | Validation or business-rule failure. The message is shown. |
| 401 | Not authenticated or token expired. The client calls `/auth/refresh` once, then signs the user out. |
| 403 | Authenticated but not allowed. Shows "You do not have permission to do that." |
| 404 | Not found. |
| 409 | State conflict (double booking, duplicate email, stage gate). The message is shown. |
| 5xx | Generic error with a retry button. |

### Error codes used by the UI

| Code | Raised when |
|---|---|
| `BAD_CREDENTIALS` | Login fails. |
| `EMAIL_TAKEN` | Registering an email that already exists. |
| `BED_CONFLICT` | A booking, or a re-allocation, overlaps an existing booking that holds the bed. |
| `BED_UNAVAILABLE` | The bed is `MAINTENANCE` or `BLOCKED`. |
| `BED_IN_USE` | Changing a bed's status while an active booking holds it. |
| `CHECKPOINT_INCOMPLETE` | Moving a pipeline forward while the current stage's checklist is not complete. |
| `HAS_ACTIVE_BOOKINGS` | Archiving a property that still has active bookings. |
| `HAS_HISTORY` | Deleting a property that has booking history. |

---

## 2. Authentication (proposal: PD-15)

* `POST /auth/login` `{ email, password }` → `AuthSession { accessToken, expiresAt, user }`. Also sets the **httpOnly, Secure, SameSite=Strict refresh cookie**.
* `POST /auth/register` `{ firstName, lastName, email, phone, password }` → `AuthSession`. Creates a `CUSTOMER` user and a linked `Customer` record.
* `POST /auth/refresh` (cookie only, no body) → `AuthSession`. Used on page load to restore the session, and after a 401.
* `POST /auth/logout` → 204. Clears the refresh cookie and revokes the token.
* `POST /auth/password-reset` `{ email }` → 204. Always answers 204, so it cannot be used to discover accounts.

Frontend behaviour:
* The access token is held **in memory only**, never in localStorage or sessionStorage, and is sent as `Authorization: Bearer <token>`.
* Axios is configured with `withCredentials: true`. The backend must enable CORS with credentials for the frontend origin only (no `*`).
* The `user` object (`User`) must contain `role`, and also `partnerId` for `PARTNER_USER` and `customerId` for `CUSTOMER`. The UI uses these for navigation only. **Every endpoint must enforce role and ownership on the server.**

Roles: `SUPER_ADMIN, ADMIN, OPERATIONS_MANAGER, SALES_MANAGER, SALES_EXECUTIVE, CUSTOMER_SUPPORT, FINANCE_MANAGER, PROPERTY_MANAGER, PARTNER_USER, CUSTOMER`. Permissions per role: see `03-roles-permissions.md`.

---

## 3. Endpoints

Legend for the **Who** column: `public` = no auth, `cust` = the customer themself, `partner` = partner user (own partner's data only), `staff:<perm>` = staff role holding the permission.

### 3.1 Public & properties

| Method | Path | Who | Request | Response | Notes |
|---|---|---|---|---|---|
| GET | `/properties` | public / staff | `PropertyQuery` (query) | `Page<PropertySummary>` | Anonymous and customer callers see **only `ACTIVE` + `salesReady`** properties, whatever filters they send. Partners see only their own. `q` matches name, locality and city. `moveInDate` + `availableOnly` keep properties with at least one bed free from that date. Sort keys: `name`, `startingPrice`, `availableBeds`. |
| GET | `/properties/{idOrSlug}` | public / staff | – | `PropertyDetail` | Accepts the id **or** the slug. Includes rooms and beds. Non-staff callers get 404 for properties that are not sales-ready. |
| GET | `/properties/locations` | public | – | `{ city, localities[] }[]` | From active properties. |
| GET | `/properties/{id}/availability` | public | `moveInDate?` | `Room[]` | Bed `status` is evaluated **for that date**: a bed is `AVAILABLE` if no bed-holding booking overlaps. |
| POST | `/public/enquiries` | public | `EnquiryInput` | `{ reference }` | Creates a Sales lead at stage `LEAD_GENERATION`. Rate-limit this endpoint and add a captcha. |
| POST | `/properties` | staff:property:write | `PropertyInput` | `Property` | A `BEYOND` property requires `partnerId`. The category must match the ownership type (Within: SELECT/GO/CHAPTERS; Beyond: CIRCLE/COLLECTIVE). |
| PUT | `/properties/{id}` | staff:property:write | `PropertyInput` | `Property` | A Property Manager may only edit properties in their `propertyIds` scope. |
| POST | `/properties/{id}/archive` | staff:property:archive | – | `Property` | 409 `HAS_ACTIVE_BOOKINGS`. |
| DELETE | `/properties/{id}` | staff:property:archive | – | 204 | 409 `HAS_HISTORY`. |
| PATCH | `/properties/{id}/sales-ready` | staff:property:write | `{ salesReady }` | `Property` | To set true, the property must be `ACTIVE`, have at least one room and at least one image. |
| POST | `/properties/{id}/rooms` | staff:property:write | `RoomInput & { bedCount }` | `Room` | Room numbers are unique per property. Beds are labelled A, B, C… |
| PUT | `/properties/{id}/rooms/{roomId}` | staff:property:write | `RoomInput` | `Room` | |
| DELETE | `/properties/{id}/rooms/{roomId}` | staff:property:write | – | 204 | 409 if any active booking is in the room. |
| POST | `/properties/{id}/rooms/{roomId}/beds` | staff:property:write | `{ label }` | `Bed` | |
| PATCH | `/properties/{id}/beds/{bedId}` | staff:property:write | `{ status }` | `Bed` | Only `AVAILABLE`, `MAINTENANCE` and `BLOCKED` can be set by hand. `RESERVED`/`OCCUPIED` come from bookings. 409 `BED_IN_USE`. |
| GET | `/properties/{id}/performance` | staff / partner (own) | – | `PropertyPerformance` | Revenue = **verified** incoming payments only. |
| PATCH | `/properties/{id}/documents/{docId}` | staff:property:write | `{ status }` | `DocumentRef` | |

### 3.2 Customers

| Method | Path | Who | Request | Response | Notes |
|---|---|---|---|---|---|
| GET | `/customers` | staff:bookings:read | `PageQuery & { segment? }` | `Page<Customer>` | `q`: name, email, phone. |
| GET | `/customers/{id}` | staff:bookings:read | – | `Customer` | |
| GET | `/customers/me` | cust | – | `Customer` | |
| PUT | `/customers/me` | cust | `CustomerProfileInput` | `Customer` | The email cannot be changed here. |
| POST | `/customers/me/documents` | cust | multipart: `category`, `file` | `DocumentRef` | PDF/JPG/PNG, at most 5 MB. Validate the **content type on the server** (magic bytes) and virus-scan. Store in private object storage. `DocumentRef.url` must be a **short-lived signed URL** issued on request, never a public URL. Sets the status to `SUBMITTED` and mirrors it onto the open onboarding case's `kycDocuments`. |

### 3.3 Bookings & renewals

| Method | Path | Who | Request | Response | Notes |
|---|---|---|---|---|---|
| GET | `/bookings` | staff:bookings:read, partner | `BookingQuery` | `Page<Booking>` | Partners get bookings at their own properties only. `q`: booking number, customer name, property name. `from`/`to` filter on `moveInDate`. |
| GET | `/bookings/me` | cust | – | `Booking[]` | |
| GET | `/bookings/{id}` | owner cust, partner (own property), staff | – | `Booking` | |
| POST | `/bookings/quote` | cust, staff | `BookingQuoteRequest` | `BookingQuote` | **The server computes `monthlyRent`, `deposit` and `bookingAmount` (PD-05, PD-07).** `available` = no overlap. `note` explains the amount to the user. |
| POST | `/bookings` | cust, staff:bookings:write | `CreateBookingRequest` | `Booking` | See the integrity rules in §4. As a customer, `customer` updates their own profile. As staff, an existing customer is matched by email or a new one is created. `leadId` links the booking to the lead. |
| POST | `/bookings/{id}/availability-confirmation` | staff:bookings:confirm | – | `Booking` | 400 while `partnerAcknowledgement = PENDING`. |
| POST | `/bookings/{id}/partner-response` | partner (own), staff | `{ decision: ACKNOWLEDGED\|DECLINED, note? }` | `Booking` | Only while `PENDING`. `DECLINED` → status `REJECTED`, the bed is released, and Finance is notified for any refund. |
| POST | `/bookings/{id}/allocation` | staff:bookings:write | `AllocationRequest { roomId, bedId }` | `Booking` | Same overlap check (`BED_CONFLICT`), excluding the booking itself. |
| POST | `/bookings/{id}/cancellation-request` | owner cust, staff | `{ reason }` | `Booking` | Status → `CANCELLATION_REQUESTED`; the bed stays held. |
| POST | `/bookings/{id}/cancellation-decision` | staff:bookings:cancel | `{ decision: APPROVED\|REJECTED, note? }` | `Booking` | `APPROVED` → `CANCELLED`, bed released. **No automatic refund (PD-08).** `REJECTED` → the previous status is restored. |
| PATCH | `/bookings/{id}` | staff:bookings:write | `{ moveOutDate }` | `Booking` | Must be after `moveInDate`. |
| GET | `/renewals` | cust (own), staff | `PageQuery & { customerId? }` | `Page<RenewalRequest>` | |
| POST | `/renewals` | owner cust | `{ bookingId, requestedUntil, note? }` | `RenewalRequest` | Only for `CONFIRMED`/`CHECKED_IN` bookings. 409 if a request is already open. |
| POST | `/renewals/{id}/decision` | staff:bookings:write | `{ decision: APPROVED\|DECLINED, note? }` | `RenewalRequest` | `APPROVED` extends `moveOutDate`; the overlap check must pass. Terms are not computed (PD-14). |

### 3.4 Payments & statements

| Method | Path | Who | Request | Response | Notes |
|---|---|---|---|---|---|
| GET | `/payments` | staff:payments:read, partner | `PaymentQuery` | `Page<Payment>` | Partners see payouts and payments for their properties only. |
| GET | `/payments/me` | cust | – | `Payment[]` | |
| GET | `/payments/{id}` | owner / staff | – | `Payment` | |
| POST | `/payments/initiate` | owner cust, staff | `{ bookingId, method }` | `PaymentInitiation { paymentId, amount, checkoutUrl, simulated }` | The amount is the server's `bookingAmount`; never trust a client amount. Return the gateway `checkoutUrl` (the UI redirects to it) or `null` for a collect flow. 400 if a payment is already `AWAITING_VERIFICATION`/`VERIFIED`. |
| POST | `/payments/{id}/verification` | staff:payments:verify | `{ reference, note? }` | `Payment` | Manual verification by Finance against a bank or gateway reference. Sets `VERIFIED`, `verification.source = FINANCE_MANUAL`, and issues `receiptNumber`. |
| POST | `/payments/{id}/failure` | staff:payments:verify | `{ note }` | `Payment` | Not allowed on `VERIFIED`/`REFUNDED`. |
| POST | `/payments/outgoing` | staff:payments:refund / payments:payout | `RecordOutgoingPaymentInput` | `Payment` | Records a refund or payout **already sent**. A `REFUND` needs `bookingId`; a `PARTNER_PAYOUT` needs `partnerId`. |
| GET | `/payments/{id}/receipt` | owner / staff | – | `application/pdf` | **Only for `VERIFIED` incoming payments**, otherwise 400. |
| GET | `/commission-statements` | staff:payments:read, partner | `PageQuery & { partnerId?, status? }` | `Page<CommissionStatement>` | The calculation basis is PD-06. |
| PATCH | `/commission-statements/{id}` | partner (own: `SHARED`→`APPROVED`/`DISPUTED`), staff:payments:payout | `{ status }` | `CommissionStatement` | |
| *(backend)* | `POST /webhooks/payments/{provider}` | gateway | provider payload | 200 | **Not called by the frontend.** Verify the signature, then set `VERIFIED` with `verification.source = GATEWAY_WEBHOOK`. This is the only automated path to `VERIFIED`. |

`simulateGatewayCompletion` exists only in the mock. The REST client rejects it, and no endpoint is needed.

### 3.5 Pipelines (shared shape)

Partner Onboarding (`/partner-leads`), Sales (`/leads`), Customer Onboarding (`/onboarding-cases`) and Tickets (`/tickets`) share these sub-resources:

| Method | Path | Request | Notes |
|---|---|---|---|
| POST | `{base}/{id}/stage` | `{ stage }` | **Stage gate:** forward moves only to the *next* stage, and only when every checklist item of the current stage is done (otherwise 400 `CHECKPOINT_INCOMPLETE`, with the open items in `message`). Backward moves are allowed and logged. Rejected when `outcome` is `WON`/`LOST`. |
| PATCH | `{base}/{id}/stages/{stage}/checklist/{itemId}` | `{ done }` | Records `doneAt` and `doneBy` from the token, not the body. |
| POST | `{base}/{id}/activities` | `{ type, message }` | `type`: `NOTE, CALL, EMAIL, WHATSAPP, MEETING, VISIT`. |
| POST | `{base}/{id}/assignee` | `{ employeeId }` | |
| POST | `{base}/{id}/outcome` | `{ outcome, reason? }` | `LOST` requires a reason. A lead becomes `WON` **only automatically** when its booking is confirmed. |
| PATCH | `{base}/{id}` | partial | Also used for `{ followUpDate }`. |

Each record carries `stages: StageProgress[]`, with one entry per stage and the checklist labels from `src/config/processes.ts`. Those labels come from the Service Architecture deck and should be seeded on the backend the same way. Each record also carries `activities: Activity[]`, newest first.

**Partner Onboarding** (`/partner-leads`, staff:partnerOnboarding:*)
`GET` list (`stage, outcome, assignedTo, q`), `GET /{id}`, `POST` (`PartnerLeadInput`), and these stage forms:
* `PUT /{id}/qualification` `{ commercialFit, propertyFit, operatorFit, notes? }`
* `PUT /{id}/assessment` `{ scores: Record<criterion, 1..5>, notes? }` (PD-20)
* `PUT /{id}/commercials` `{ terms, pricingNotes?, paymentTerms?, responsibilities?, agreed }` (PD-06)
* `PUT /{id}/agreement` `{ status: NOT_SENT|SENT|SIGNED|APPROVED, reference? }`
* `POST /{id}/convert` → `Partner`. Allowed only at `ONBOARD`/`SALES_READY`; 409 if already converted.

Extra gates: → `AGREEMENT` requires `commercials.agreed`. → `ONBOARD` requires the agreement to be `SIGNED`/`APPROVED`.

**Sales** (`/leads`, staff:sales:*)
* `GET /{id}/matches` → `PropertySummary[]`: active, sales-ready properties within the lead's city, gender, budget and sharing requirements, with at least one free bed.
* `POST /{id}/presentations` `{ propertyIds, channel }`
* `POST /{id}/visits` `{ propertyId, scheduledAt }` (future only), `PATCH /{id}/visits/{visitId}` `{ status, feedback? }`
* `POST /{id}/follow-ups` `{ dueAt, note }`, `POST /{id}/follow-ups/{fid}/complete`
* `POST /{id}/booking` `{ bookingId }`. Creating a booking with `leadId` links it automatically.

Extra gates: → `PAYMENT` requires a linked booking. → `CONFIRMATION` requires that booking to be `CONFIRMED`. The `PAYMENT` stage items can only be ticked once the payment is `VERIFIED`.

**Customer Onboarding** (`/onboarding-cases`, staff:onboarding:*)
A case is created **by the server when a booking becomes `CONFIRMED`**. There is no POST endpoint.
* `GET /me` (cust) → own cases.
* `POST /{id}/advance`: completes the current stage and opens the next. This is the same gate, but forward-only.
* `PATCH /{id}/documents/{docId}` `{ status: VERIFIED|REJECTED, note? }`. Only `SUBMITTED` documents can be verified. The change is mirrored to `Customer.documents`.
* `PUT /{id}/welcome-info` `{ wifiNetwork?, accessInstructions?, contactPerson?, notes? }`. **Do not store Wi-Fi passwords here.**
* `POST /{id}/check-in` `{ identityVerified: true, handoverNotes? }`. Only at stage `CHECK_IN`, and only for a `CONFIRMED` booking. Sets the booking to `CHECKED_IN` and the bed to `OCCUPIED`.
* `POST /{id}/feedback` (owner cust) `{ rating 1..5, comment? }`

Gates: `PAYMENT` items require the booking payment to be `VERIFIED`. The "KYC verified" item requires every KYC document to be `VERIFIED`.

**Tickets** (`/tickets`)
* `GET` (staff:tickets:read; `status, priority, propertyId, assignedTo, q`), `GET /me` (cust), `POST` (cust: `TicketInput`, for a property where they have a booking).
* `PATCH /{id}` `{ status }`. `RESOLVED` is only allowed via `/resolution`.
* `POST /{id}/stage` `{ stage }`. → `ASSIGN` requires an assignee. → `CONFIRM`/`FEEDBACK`/`RETAIN` require `RESOLVED`.
* `POST /{id}/escalations` `{ to, reason }`. Escalating to a partner should also create a `PartnerIssue`.
* `POST /{id}/resolution` `{ resolutionNotes }` → `RESOLVED`, stage `CONFIRM`, and the customer is notified.
* `POST /{id}/feedback` (owner cust, resolved only) `{ rating, comment? }`
* `POST /{id}/replies` (owner cust) `{ message }`. Moves `WAITING` → `IN_PROGRESS`.

### 3.6 Partners

| Method | Path | Who | Notes |
|---|---|---|---|
| GET | `/partners` | staff:partners:read | `status, q` |
| GET | `/partners/me` | partner | Own partner record. |
| GET | `/partners/{id}` | staff / partner (own) | |
| POST | `/partners` | staff:partners:write | `PartnerInput`. Normally created through `/partner-leads/{id}/convert`. |
| PATCH | `/partners/{id}` | staff:partners:write / partner (own) | **Partners may change `contacts` only.** Business identity and bank details go through Hostella. |
| GET | `/partners/{id}/performance` | staff / partner (own) | `PartnerPerformance` |
| GET / POST | `/partners/{id}/availability-updates` | staff / partner (own) | POST `{ propertyId, availableBeds (0..totalBeds), note? }` |
| POST | `/partners/{id}/availability-updates/{uid}/verify` | staff:partners:write | Marks the update as checked. It does **not** change bed statuses. |
| GET / POST | `/partners/{id}/issues` | staff / partner (own) | POST `{ propertyId, title, description, priority }` |
| PATCH | `/partners/{id}/issues/{issueId}` | staff / partner (own) | `{ status, resolution?, owner? }`. `RESOLVED` needs a resolution. |
| POST | `/partners/{id}/reviews` | staff:partners:write | `{ period, rating 1..5, summary }` |
| PUT | `/partners/{id}/renewal` | staff:partners:write | `{ status, reminderDate?, notes? }` |
| PATCH | `/partners/{id}/relationship/{stage}/checklist/{itemId}` | staff:partners:write | Life cycle checklist. There is no linear gate. |
| PATCH | `/partners/{id}/properties/{pid}/rooms/{roomId}/price` | partner (own) | `{ monthlyRent }`. Applies to new bookings only; Hostella is notified (PD-19). |

### 3.7 Dashboard, reports, search, users, notifications

| Method | Path | Who | Notes |
|---|---|---|---|
| GET | `/dashboard/admin` | staff:dashboard:view | `AdminDashboardSummary`. **All figures computed from live data**; revenue = verified payments only. Set `sampleData: false` in production. |
| GET | `/reports/{key}` | staff:reports:read | `key` ∈ `occupancy, property-performance, revenue, bookings, customers, partners, payments, sales-conversion, support`. Filters: `ReportFilters` (`from, to, propertyId, city, category, ownershipType`). Returns a `ReportResult` (columns, rows, optional chart and totals). The UI renders whatever columns are returned. |
| GET | `/reports/{key}/export?format=csv\|xlsx` | staff:reports:export | *Recommended* for large or audited exports. The UI currently exports the rows on screen client-side. |
| GET | `/search?q=` | staff | `GlobalSearchResult[]` (at most 10): properties, bookings, customers, leads, tickets, partners. Scope results to the caller's permissions. |
| GET | `/users` | staff:users:read | `PageQuery & { role? }` |
| GET | `/users/employees` | staff | `EmployeeRef[]` of active staff (for assignee pickers). |
| POST | `/users` | staff:users:write | `UserInput`. Sends an **invitation e-mail**; the user sets their own password. Customers cannot be created here. A `PARTNER_USER` needs `partnerId`. |
| PUT | `/users/{id}` | staff:users:write | A user cannot change their own role or disable themselves. |
| GET | `/notifications` | any | Newest first, for the current user. |
| POST | `/notifications/{id}/read`, `/notifications/read-all` | any | 204 |

---

## 4. Integrity rules the backend must enforce

These rules live in the UI for feedback only, in `src/utils/bookingRules.ts` (unit-tested). **The server is the source of truth.**

1. **No double booking.** A bed is held by a booking in status `PENDING_AVAILABILITY, PENDING_PAYMENT, PAYMENT_UNDER_VERIFICATION, CONFIRMED, CHECKED_IN, CANCELLATION_REQUESTED`. Two holding bookings for the same bed must not overlap. Ranges are half-open `[moveInDate, moveOutDate)`; an open-ended booking runs to infinity. Use a DB-level guard: a transaction with `SELECT … FOR UPDATE` on the bed row, or a PostgreSQL exclusion constraint on `daterange`.
2. **A booking is `CONFIRMED` only when `availabilityConfirmed = true` AND the booking payment is `VERIFIED`.** Derive the status on the server whenever either input changes. The client never sends a status.
   * Within properties: availability is confirmed when a conflict-free bed is allocated.
   * Beyond properties: availability needs partner acknowledgement (`partnerAcknowledgement = ACKNOWLEDGED`), then staff confirmation if required (PD-17).
3. **Payment status `VERIFIED` comes only from** a signed gateway webhook, or Finance manual verification with a reference. Gateway redirects and client callbacks **never** verify a payment. After the customer pays, the status is `AWAITING_VERIFICATION`.
4. **Receipts** are issued only for `VERIFIED` incoming payments.
5. **On `CONFIRMED`**, create the Customer Onboarding case, link the Sales lead (mark it `WON`), and notify the customer and, for Beyond, the partner.
6. **Stage gates** as described in §3.5. `doneBy`, `completedBy` and activity `by` come from the authenticated user, never from the request body.
7. **Ownership checks on every request**: customers see only their own data; partner users only their partner's properties, bookings, payments, statements and issues; a Property Manager only properties in their scope (if one is set).
8. **Document verification** is a staff action recorded with who and when. The frontend never marks a document verified.

---

## 5. Booking status reference

```
PENDING_AVAILABILITY ──(availability confirmed)──► PENDING_PAYMENT ──(customer pays)──► PAYMENT_UNDER_VERIFICATION
        │                                                                                         │
        └──────────── (payment verified + availability confirmed, in any order) ──────────────► CONFIRMED ──(check-in)──► CHECKED_IN ──(move-out)──► COMPLETED
Any bed-holding status ──(customer requests)──► CANCELLATION_REQUESTED ──(approved)──► CANCELLED   (rejected → previous status)
PENDING_AVAILABILITY ──(partner declines)──► REJECTED
```
`paymentStatus` on a booking mirrors its `BOOKING_ADVANCE` payment: `NOT_INITIATED | INITIATED | AWAITING_VERIFICATION | VERIFIED | FAILED | …`.
