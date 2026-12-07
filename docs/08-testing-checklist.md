# 08 · Testing Checklist

## Automated (`npm test`)

| Suite | File | Covers |
|---|---|---|
| Booking rules | `src/utils/bookingRules.test.ts` | Half-open overlap, bed conflicts, status derivation, receipt eligibility |
| Booking flow (mock backend) | `src/services/mock/bookingFlow.test.ts` | Quote → create → conflict 409 → simulated payment stays *awaiting verification* → Finance verify → CONFIRMED → onboarding case opened; stage gates |
| Route smoke | `src/routes/smoke.test.tsx` | Every route renders for its role with no error boundary, 404, no-access page or React errors; role guards redirect |

Run `npm run typecheck` and `npm run build` before every merge.

## Manual: each item tested on mobile (375 px), tablet (768 px) and desktop (1280 px+)

### Public
- [ ] Hero shows "Live Better. Feel at Home." with both CTAs leading to `/spaces`.
- [ ] Explore filters update the URL; back/forward restores them; empty state when nothing matches.
- [ ] Property detail shows rent only as returned by the API; no invented prices.
- [ ] Enquiry form validates and creates a lead (visible in the admin Sales CRM).
- [ ] No horizontal scroll on any page.

### Resident
- [ ] Booking wizard: an occupied/reserved bed for the dates cannot be chosen; the server's 409 is shown if there is a race.
- [ ] Simulated payment shows the *Simulated* badge and "awaiting verification"; **no** receipt and **no** "confirmed" message.
- [ ] After Finance verifies and staff confirm availability, the booking shows Confirmed and the receipt can be downloaded.
- [ ] Document upload rejects files over 5 MB and other file types; nothing appears in DevTools → Application storage.
- [ ] A ticket can be raised and replied to; feedback is available only after it is resolved.

### Admin
- [ ] Every role sees only its permitted navigation items (compare with `03-roles-permissions.md`).
- [ ] Pipelines: "Complete & move" is disabled until the checklist is done; the stage gate message appears if bypassed.
- [ ] Sales: board and table views; assign; mark lost needs a reason; booking hand-off pre-fills the lead.
- [ ] Bookings: creating an overlapping booking for a bed is refused; re-allocation shows only free beds.
- [ ] Payments: Verify needs a reference; Mark failed needs a reason; only Finance/Admin see these actions.
- [ ] Onboarding: check-in is blocked until KYC is verified.
- [ ] Reports: filters apply; CSV and Excel open correctly; cells beginning with `=` are neutralised.
- [ ] Dashboard figures match the underlying lists (no hard-coded statistics).

### Partner
- [ ] Only their own properties, bookings and statements appear.
- [ ] Booking list shows first name + last initial only.
- [ ] Pricing change states it applies to new bookings only.

### Security (against the real API)
- [ ] Access token is not found in localStorage, sessionStorage or cookies readable by JS.
- [ ] Calling a hidden admin endpoint as a customer returns 403.
- [ ] Changing an id in the URL to another customer's record returns 403/404.
- [ ] Logout clears the session; a reload does not restore it.

### Accessibility
- [ ] Keyboard-only: every dialog, menu, tab and form can be reached and closed (Esc).
- [ ] Screen reader: form errors are announced; every page has one `h1`.
- [ ] Lighthouse accessibility ≥ 90 on Home, Explore, Property detail and Login.
