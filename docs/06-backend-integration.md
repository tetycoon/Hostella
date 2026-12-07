# 06 · Backend Integration Guide (Spring Boot)

This guide is for the team building the Java / Spring Boot API. The endpoint list, error format and integrity rules are in [`05-api-contract.md`](05-api-contract.md). This file covers **how to switch the frontend over** and **what the backend must own**.

## 1. Switching from mock to REST

1. Set the following in `.env.local` (or the deployment environment):
   ```
   VITE_USE_MOCKS=false
   VITE_API_BASE_URL=https://api.example.com/api/v1
   ```
2. Rebuild (`npm run build`). Vite inlines `VITE_*` variables at build time.
3. Nothing else changes. Every page calls `api.<service>`, which `src/services/index.ts` maps to `src/services/api/*.api.ts` when mocks are off. The mock code is then never downloaded.

## 2. Where the frontend expects things

| Concern | Frontend location | Backend responsibility |
|---|---|---|
| Endpoint paths and payloads | `src/services/api/*.api.ts` | Match them, or change the paths in these files (the only place they appear). |
| Types / DTOs | `src/types/*.ts` | JSON field names in camelCase; dates `YYYY-MM-DD`; timestamps ISO-8601 UTC; money as integer rupees (see contract §1). |
| Pagination | `Page<T>` in `src/types/common.ts` | Return `{ content, page, size, totalElements, totalPages }`. Spring's `Page` can be mapped with a small DTO. |
| Sorting | `sort=field,asc\|desc` | Spring's `Pageable` handles this format natively. |
| Array params | `amenities=a&amenities=b` | The Axios `paramsSerializer` already sends Spring's format. |
| Errors | `ApiError` from `http.ts` | Body `{ status, code, message, fieldErrors? }`. The UI shows `message` as written, so write it for end users. |
| Validation | Zod schemas in `src/schemas` | **Re-validate everything.** Client validation is a convenience. |

## 3. Authentication (proposal, PD-15)

* `POST /auth/login` returns `{ accessToken, user }`. Set the refresh token as an **httpOnly, Secure, SameSite=Strict** cookie scoped to `/api/v1/auth`.
* `POST /auth/refresh` reads the cookie and returns `{ accessToken }`. The interceptor calls it once per burst of 401s, then retries the request.
* `POST /auth/logout` clears the cookie. `GET /auth/me` returns the current user and permissions.
* The frontend keeps the access token **only in memory** (`tokenStore.ts`). A page reload calls `/auth/refresh` to restore the session.
* CORS: allow the frontend origin, `allowCredentials=true`, and the `Authorization` and `Content-Type` headers. Because the refresh cookie is used, add CSRF protection to `/auth/refresh` (for example a double-submit token or an Origin check).
* Hash passwords server-side (bcrypt or argon2). The frontend never stores passwords.

## 4. Rules the backend must enforce

The mock implements these so the UI can be built and tested. **They are not security controls in the browser.**

1. **Authorisation**: check the permission in `03-roles-permissions.md` **and data scope** (customer, partner, property-manager scope) on every endpoint.
2. **Bed conflicts**: reject a booking or re-allocation if the bed has a holding booking with an overlapping half-open `[moveIn, moveOut)` range. Use a DB constraint or `SELECT … FOR UPDATE` so concurrent requests cannot both pass. Return `409 BED_CONFLICT`.
3. **Booking status**: `CONFIRMED` only when `availabilityConfirmed && paymentStatus == VERIFIED`. The frontend never sends a status directly.
4. **Payments**: only a verified gateway webhook (signature checked) or a Finance user with a reference may set `VERIFIED`. Receipts are generated only for verified payments. The client never sends an amount for a booking payment; the server computes it from the quote.
5. **Pipeline gates**: refuse a stage move while the current stage's checklist is incomplete (`409 CHECKPOINT_INCOMPLETE`). Do not allow skipping stages.
6. **Side effects on confirmation**: open the Customer Onboarding case, mark the linked lead WON, and notify the resident and partner users (see `onBookingConfirmed` in `src/services/mock/kernel.ts` for the reference behaviour).
7. **Check-in** requires verified identity documents.
8. **KYC files**: virus-scan, store encrypted (for example S3 with SSE), serve through short-lived signed URLs, restrict access to onboarding staff, and set retention rules.
9. **Personal data minimisation**: partner endpoints return the resident's first name + last initial only.
10. **Audit**: record actor and timestamp for verification, refunds, payouts, role changes, KYC decisions and check-ins.

## 5. Payments gateway (PD-16)

```
UI ── POST /payments/initiate {bookingId, purpose} ──► API creates PaymentIntent (status DUE/INITIATED)
   ◄── { paymentId, checkoutUrl } ──
UI redirects to checkoutUrl ──► Gateway ──► webhook POST /payments/webhook (signature verified) ──► VERIFIED
UI returns to /portal/bookings/:id?payment=:paymentId and polls GET /payments/:id
```

The mock's "Gateway simulator" panel only appears when `VITE_USE_MOCKS=true`.

## 6. File uploads

`multipart/form-data` with the field `file`, plus `category`. Limit 5 MB; types pdf / jpg / png (the server checks the content, not just the extension). Return the document metadata, never the file bytes.

## 7. Exports

The Reports screen builds CSV/Excel on the client from the rows the reports endpoint returns. For large data sets, add a server export endpoint and replace `exportRows` in `ReportsPage`.

## 8. Integration checklist

- [ ] `.env` switched; app loads with no requests to mock modules (check the Network tab).
- [ ] Login, refresh after reload, logout, and 401 → refresh → retry all work.
- [ ] Each role sees only its own navigation, and the **API returns 403** for any hidden action called directly.
- [ ] A customer cannot read another customer's booking by changing the id in the URL (404 or 403).
- [ ] Two simultaneous bookings for the same bed: one succeeds, one gets 409.
- [ ] Payment webhook verifies the booking; the receipt appears; there is no receipt before that.
- [ ] Stage moves with an incomplete checklist return 409 and the message is shown.
- [ ] Validation errors return `fieldErrors`, and messages appear next to the fields.
- [ ] Run the testing checklist (`08-testing-checklist.md`) against the real API.
