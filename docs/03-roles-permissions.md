# 03 · Roles & Permissions

The source of truth in code is `src/config/permissions.ts` (`ROLE_PERMISSIONS`). The admin UI shows the same matrix live under **Users & Roles → Roles & permissions**.

> **Security note.** Frontend permissions only decide what is *shown*: navigation, buttons and pages. They are not a security control. The Spring Boot backend must check the same permission **and data ownership** on every endpoint (see `05-api-contract.md` §4). A user who edits the JavaScript can see hidden buttons, but the API must still refuse the action.

## Roles

| Role | Area | Purpose (from the brief) |
|---|---|---|
| `SUPER_ADMIN` | Admin dashboard | Everything, including managing users and roles. |
| `ADMIN` | Admin dashboard | Everything except changing users and roles. |
| `OPERATIONS_MANAGER` | Admin dashboard | Properties, partners, bookings, onboarding, support; read-only on payments and sales. |
| `SALES_MANAGER` | Admin dashboard | Sales CRM incl. assignment; partner sourcing; can create and confirm bookings. |
| `SALES_EXECUTIVE` | Admin dashboard | Works own leads; creates booking requests; partner lead sourcing. |
| `CUSTOMER_SUPPORT` | Admin dashboard | Tickets and Customer Onboarding. |
| `FINANCE_MANAGER` | Admin dashboard | Payments: verification, refunds, payouts, statements; reports. |
| `PROPERTY_MANAGER` | Admin dashboard | Rooms and beds, onboarding, tickets for their properties (optional `propertyIds` scope). |
| `PARTNER_USER` | Partner portal | Their own partner's properties, availability, pricing, bookings, statements, issues. |
| `CUSTOMER` | Resident portal | Their own bookings, payments, documents, tickets, feedback, renewals. |

## Permission matrix (staff)

✔ = allowed · – = not allowed

| Permission | Super Admin | Admin | Ops Mgr | Sales Mgr | Sales Exec | Support | Finance | Property Mgr |
|---|:-:|:-:|:-:|:-:|:-:|:-:|:-:|:-:|
| `dashboard:view` | ✔ | ✔ | ✔ | ✔ | ✔ | ✔ | ✔ | ✔ |
| `property:read` | ✔ | ✔ | ✔ | ✔ | ✔ | ✔ | ✔ | ✔ |
| `property:write` | ✔ | ✔ | ✔ | – | – | – | – | ✔ |
| `property:archive` | ✔ | ✔ | – | – | – | – | – | – |
| `partnerOnboarding:read` | ✔ | ✔ | ✔ | ✔ | ✔ | – | – | – |
| `partnerOnboarding:write` | ✔ | ✔ | ✔ | ✔ | ✔ | – | – | – |
| `sales:read` | ✔ | ✔ | ✔ | ✔ | ✔ | – | – | – |
| `sales:write` | ✔ | ✔ | – | ✔ | ✔ | – | – | – |
| `sales:assign` | ✔ | ✔ | – | ✔ | – | – | – | – |
| `onboarding:read` | ✔ | ✔ | ✔ | ✔ | – | ✔ | – | ✔ |
| `onboarding:write` | ✔ | ✔ | ✔ | – | – | ✔ | – | ✔ |
| `tickets:read` | ✔ | ✔ | ✔ | – | – | ✔ | – | ✔ |
| `tickets:write` | ✔ | ✔ | ✔ | – | – | ✔ | – | ✔ |
| `tickets:assign` | ✔ | ✔ | ✔ | – | – | – | – | – |
| `partners:read` | ✔ | ✔ | ✔ | ✔ | – | ✔ | ✔ | ✔ |
| `partners:write` | ✔ | ✔ | ✔ | – | – | – | – | – |
| `bookings:read` | ✔ | ✔ | ✔ | ✔ | ✔ | ✔ | ✔ | ✔ |
| `bookings:write` | ✔ | ✔ | ✔ | ✔ | ✔ | – | – | – |
| `bookings:confirm` | ✔ | ✔ | ✔ | ✔ | – | – | – | – |
| `bookings:cancel` | ✔ | ✔ | ✔ | – | – | – | – | – |
| `payments:read` | ✔ | ✔ | ✔ | ✔ | – | – | ✔ | – |
| `payments:verify` | ✔ | ✔ | – | – | – | – | ✔ | – |
| `payments:refund` | ✔ | ✔ | – | – | – | – | ✔ | – |
| `payments:payout` | ✔ | ✔ | – | – | – | – | ✔ | – |
| `reports:read` | ✔ | ✔ | ✔ | ✔ | – | – | ✔ | – |
| `reports:export` | ✔ | ✔ | ✔ | ✔ | – | – | ✔ | – |
| `users:read` | ✔ | ✔ | – | – | – | – | – | – |
| `users:write` | ✔ | – | – | – | – | – | – | – |

These defaults are proposals. The brief names the roles but not their exact rights; confirm them with the business (related: PD-17).

## Data-scope rules (must be enforced server-side)

| Who | Can see |
|---|---|
| `CUSTOMER` | Only records where `customerId = token.customerId`: bookings, payments, receipts, documents, onboarding cases, tickets, renewals, notifications. |
| `PARTNER_USER` | Only data for properties where `property.partnerId = token.partnerId`: bookings, payments and payouts, statements, issues, availability updates, performance. Partner users see a resident's first name and last initial in booking lists; no contact or KYC details. |
| `PROPERTY_MANAGER` | When `propertyIds` is set, only those properties, plus their bookings, tickets and onboarding cases. |
| Staff (others) | All records, filtered by the permissions above. |
| Anonymous | Only `ACTIVE` + `salesReady` properties, and the enquiry form. |

## Sensitive actions

| Action | Required | Audit |
|---|---|---|
| Verify a payment | `payments:verify` + bank/gateway reference | `verification.verifiedBy`, `verifiedAt` |
| Record a refund or payout | `payments:refund` / `payments:payout` + reference | Outgoing payment record |
| Confirm availability | `bookings:confirm` | Booking activity |
| Approve a cancellation | `bookings:cancel` | Booking activity + note |
| Verify or reject KYC | `onboarding:write` | Onboarding activity, `verifiedBy` |
| Record check-in | `onboarding:write` + identity verified | `checkIn.by`, `checkIn.at` |
| Change roles | `users:write` (users cannot change their own role) | User audit log (backend) |
