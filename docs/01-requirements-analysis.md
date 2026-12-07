# 01 · Requirements Analysis & SRS — Hostella Living Spaces Frontend

Status: Draft v0.1 · Source documents: *Hostella Investor Pitch Deck* (12 pp., image-only) and *Hostella — Service Architecture "Building Before We Own"* (11 pp.).

This document records what the two decks say, what the frontend therefore has to do, and every point the decks leave open. Nothing here adds business rules that the decks don't state. Where the UI needs a value the decks don't give, it uses **clearly labelled sample data**, and the gap is listed in §6 *Pending Business Decisions*.

---

## 1. Business summary (from the decks)

### 1.1 Positioning
- Brand: **Hostella — Living Spaces**. Taglines: *"Live. Share. Belong."*, *"Affordable · Community-Driven · Scalable"*, *"One Brand. Many Spaces. One Seamless Experience."*
- Vision: *"To make better living accessible to everyone, through spaces and experiences designed around people."* (Long-term · Inclusive · People-first · Flexible · Scalable · Simple)
- Mission phases: **Connect → Learn → Build → Prove** (Explore · Learn · Solve · Adapt · Build · Validate · Scale).
  - *Connect*: start with partner properties.
  - *Learn*: learn the realities of co-living and build workarounds.
  - *Build*: people, systems, processes and standards needed to run Hostella's own spaces.
  - *Prove*: show that the model can acquire, serve and retain customers **before scaling owned properties**.
- Execution plan: **Finalize → Assign → Build → Pilot → Learn & Improve**. *"Build the system before we build the spaces."*

> **Implication for the platform:** the first live use is the **Beyond (partner) pilot**. Within (owned) features must exist, but the partner flows (onboarding, availability, bookings, partner payouts) are the critical path.

### 1.2 Customer segments
| Segment | Problems stated | Platform need |
|---|---|---|
| **B2C** — students and early-career professionals | Inconsistent housekeeping/maintenance; cumbersome move-ins/outs; poorly managed common spaces; community treated as a marketing layer | Simple discovery and booking, structured move-in (onboarding), ticket-based support, house rules |
| **B2B** — start-ups, new-age educational institutes | Bulk onboarding of outstation hires; students lack living spaces; no reliable long-term housing partners; operators lack institutional contracts and SLAs | Contract/bulk bookings, SLA reporting *(deferred, see §6)* |

### 1.3 Market opportunity (context only, no UI numbers)
Student clusters · early-career inflow · institutions moving to organised partners · shift from informal PGs to managed living · hybrid B2B+B2C demand. *"Scale in this market is driven by reliability, not novelty."*

### 1.4 Operating model
- **Hybrid living operator.** Two product lines: **Comfort** and **Luxury**, on one standardised operating platform.
- **B2B-anchored demand:** universities and start-ups anchor **30–50% of beds** through contracts; individuals fill the flexible inventory.
- **Property-level standardisation:** the same service schedules, escalation paths and controls at every property, with performance tracked per property.
- **Contract-ready operations:** bulk onboarding, clear service commitments, reporting, compliance readiness.
- **Operating structure:** *Lease-led* (long-term lease, full operational control) **and** *Managed property / revenue share* (partnered, where leasing is not optimal).
- **Revenue streams:** B2C monthly subscriptions; B2B bulk accommodation contracts.
- **Pricing principles:** all-inclusive monthly pricing; tiered by room type and location; volume-based pricing for B2B.

### 1.5 Living experience (feeds amenities, rules and property pages)
- *Living spaces:* fully furnished rooms with consistent layouts; clean, functional interiors; reliable utilities and high-speed internet.
- *Amenities:* power backup, RO water, laundry, scheduled housekeeping, secure access and safety provisions, basic fitness (gym or partnered access).
- *Shared spaces:* common lounges; study/work/relaxation areas; recreational spaces.
- *Community & conduct:* clear house rules and living guidelines; a balanced environment for students and professionals; community through shared spaces.

### 1.6 Unit economics & investment (illustrative, per leased property)
These figures are investor context. **They are not shown as live data anywhere in the app.**
- 40–75 rooms · 80–150 beds (2-sharing) · 70% Core / 30% Luxury · stabilised occupancy ~70–80%.
- Per-bed monthly price: Comfort ₹13,000–₹15,000; Luxury ₹17,000–₹20,000; blended ~₹15,000–₹16,500.
- OPEX ~55–70% of revenue (rent 35–45%, H&M 6–10%, B&M 5–8%, staff/Wi-Fi/overheads 8–12%).
- Capex ₹80 L–₹1.5 Cr per property; break-even ~55–60% occupancy; capital recovery ~24 months.
- Investor structure: 30% profit share + 10% SPV equity during recovery (capped at 35%), then 35% profit share.

> The per-bed ranges are used **only** to keep sample rents realistic. Sample data is labelled as such.

### 1.7 Go-to-market & growth
- GTM: Market selection → Demand access → Acquisition efficiency → Execution discipline → Retention engine.
- Lead sources named: institutional partnerships, location-led discovery and walk-ins, digital listings, resident referrals.
- Roadmap: Phase 1 *Prove the unit* (one cluster) → 2 *Deepen the cluster* → 3 *Replicate the playbook* → 4 *Accelerate selectively*.
- Avoid: city-wide launches, unproven micro-markets, capital-heavy ownership.
- *"Growth is driven by control, not footprint."* This is why the admin dashboard is built around **per-property and per-bed** metrics.

### 1.8 Service architecture — "Within & Beyond"
| Side | Meaning | Brands | Tier |
|---|---|---|---|
| **Within** | Hostella-owned/operated: *"We Own. We Operate. We Deliver."* | **Select** | Premium |
| | | **Go** | Budget |
| | | **Chapters** | Signature |
| **Beyond** | Partner properties: *"Their Space. Our Experience."* | **Circle** *or* **Collective** | Curated partner properties |
| Both | Service layer | **Concierge** | Discover · Book · Move In · Live · Support |

*"One Team. One Standard. One Experience."*

### 1.9 Processes to build (the core of the ops dashboard)
Each table below copies the deck's *Stage → Documents/Tools → Method/Checkpoint* rows. In the app they drive checklists, required documents and stage gates (`src/config/processes.ts`).

**A. Partner Onboarding** (Acquire Supply · Process): Identify → Connect → Qualify → Evaluate → Commercials → Agreement → Onboard → Sales Ready.
**B. Sales Funnel** (Acquire Customer · Funnel): Lead Generation → Qualify → Match → Present → Visit → Follow-up → Booking → Payment → Confirmation.
**C. Customer Onboarding** (Onboard Customer · Process): Booking → Allocation → Payment → Documentation → Preparation → Check-in → Orientation → Review.
**D. Customer Relationship** (Serve Customer · Life Cycle): Request/Issue → Understand → Assign → Coordinate → Resolve → Confirm → Feedback → Retain.
**E. Partner Relationship** (Manage Supplier · Life Cycle): Active Partner → Availability → Bookings → Payments → Performance → Escalations → Resolutions → Review → Renew/Expand.

---

## 2. Scope of the frontend

| # | Interface | Users | Priority for pilot |
|---|---|---|---|
| 1 | Public website | Prospective residents | High |
| 2 | Customer portal | Residents / applicants | High |
| 3 | Admin & Operations dashboard | Hostella staff (9 roles) | **Highest** |
| 4 | Partner portal | Property partners | High (Beyond pilot) |

Out of scope: the Java/Spring Boot backend, payment gateway integration (UI flow only), real document storage, email/WhatsApp sending.

## 3. Functional requirements (summary)

The full module list is in `02-module-list.md`.

- **FR-PUB** Home, Explore/Listing with filters (city, locality, category, budget, move-in date, sharing, gender policy, amenities, availability), Property detail, Room & bed availability, About, Contact, Login, Register.
- **FR-CUS** Dashboard; profile; bookings and history; payment history and receipts; documents; check-in info; house rules; support tickets; feedback; renewal requests; a 7-step booking wizard.
- **FR-ADM** Overview metrics derived from data; Property, Room and Bed management (Within/Beyond); Partner Onboarding CRM; Sales CRM (Kanban + table); Customer Onboarding; Ticketing (CRM); Partner Relationship; Bookings; Payments; Reports with CSV/Excel export; Users and Roles.
- **FR-PAR** Dashboard; profile; properties; availability and pricing updates; booking requests (acknowledge/decline); payment and commission statements; escalations; performance; agreements; renewal.

### Integrity rules the UI enforces (and the backend must enforce too)
1. **A booking is never shown as *Confirmed*** until availability is confirmed (for Beyond, by partner acknowledgement) **and** the payment is **verified**.
2. **A payment is shown as *Verified* only when the API returns `status = VERIFIED`** with a verification source. Receipts can be downloaded only for verified payments.
3. **A bed cannot be allocated twice for overlapping dates.** The UI disables conflicting beds, and the API must reject them (409).
4. **Simulated operations are labelled.** In development mode, any action that stands in for a gateway, partner or document check is marked *Simulated*.
5. Role checks in the UI only hide navigation and actions. **The backend is the authority.**

## 4. Non-functional requirements
- React + TypeScript (strict) + Vite + Tailwind + shadcn-style components (Radix) + TanStack Query + RHF + Zod + Recharts + Axios.
- Mobile-first public site; desktop-first but fully responsive dashboards; no horizontal page overflow (tables become cards on small screens).
- Accessibility: semantic landmarks, labelled inputs, visible focus rings, AA colour contrast, keyboard-operable dialogs and menus.
- Security: no secrets or passwords in code; access token kept in memory; no KYC files in browser storage; PII shown only to the roles that need it.
- The service layer can be switched between mock and REST using one environment variable (`VITE_USE_MOCKS`).

## 5. Data shown as numbers
All dashboard and report figures are **computed from the active data source** (the mock dataset in development mode, the API in production). No hard-coded statistics. The public site shows no traction numbers, because the decks give none for public use.

## 6. Pending business decisions
| # | Topic | What the decks say | What the UI does until decided |
|---|---|---|---|
| PD-01 | **Comfort/Luxury vs Select/Go/Chapters** | Pitch deck: Comfort & Luxury lines. Service deck: Select (Premium), Go (Budget), Chapters (Signature). | Brand category is set **per property** (Select/Go/Chapters/Circle/Collective). **Room tier** (Comfort/Luxury) is set **per room**. Both appear in the UI. |
| PD-02 | **Circle *or* Collective** | Shown with "or": one partner brand still to be chosen, or two tiers? | Both kept as separate categories under Beyond. Collapsing them later is a config change. |
| PD-03 | Customer Relationship checkpoints | The deck's Method/Checkpoint column repeats the Customer Onboarding text. | Stage names and tools are used as given. The checkpoints are **proposed** and marked "Proposed" in the UI. |
| PD-04 | Stage counts | Slide 5 shows Onboarding with "Retain" (9) and CRM with 7. The tables show 8 each. | The tables are followed (8 + 8). |
| PD-05 | Deposit policy | Not specified. | `deposit` is an optional field per room. Sample data uses illustrative values marked "sample". |
| PD-06 | Partner commission model and rates | "Commission" is mentioned but no model is given. | Free-form commercial terms. Commission statements show amounts supplied by the API. Sample values are labelled. |
| PD-07 | Booking advance / token amount | Not specified. | The payment step charges the amount returned by the API quote endpoint. The mock uses *advance = one month's rent + deposit*, labelled as sample. |
| PD-08 | Cancellation and refund rules | Not specified. | Customers can *request* a cancellation. Staff approve or reject. No automatic refund amounts. |
| PD-09 | KYC document list | "KYC checklist" only. | The checklist is configurable. Sample items: Government ID, photo, address proof, institution/employer ID. |
| PD-10 | Gender policy | Not mentioned. | Optional property attribute (Male / Female / Co-living / Not specified). The filter appears only "if applicable". |
| PD-11 | Launch cities and localities | "One cluster" first; no city named. | Sample cities are used and marked as sample data. |
| PD-12 | B2B contracts and bulk bookings | A core part of the model (30–50% of beds), but no process is defined. | `segment` (B2C/B2B) and organisation name are captured on customers and leads. A full B2B contract module is proposed for Phase 2. |
| PD-13 | Investor reporting | The investment structure is defined, but no reporting requirement. | Not built. Proposed for later. |
| PD-14 | Minimum stay, notice period, renewal terms | Not specified. | Renewal is a request that staff handle. No terms are computed. |
| PD-15 | Authentication design | Not specified. | Proposed: JWT access token (in memory) + httpOnly refresh cookie. See `05-api-contract.md`. |
| PD-16 | Payment gateway | Not specified. | Provider-agnostic `initiate → redirect/collect → webhook verify` flow. |
| PD-17 | Who may confirm a booking | Not specified. | Ops Manager, Sales Manager and Admin+. Partner acknowledgement is required for Beyond properties. |
| PD-18 | Ticket SLA targets and escalation matrix | "Clear service commitments" and an "Escalation Matrix" tool are named, with no content. | Priority is captured. SLA timers are not computed. Escalation targets are typed free text. |
| PD-19 | Partner price changes | The Partner Relationship "Availability" stage says "verify pricing". No approval flow is defined. | Partners can update the rent per room for new bookings. Hostella is notified, and existing bookings keep their agreed rent. Whether a change should wait for Hostella approval is open. |
| PD-20 | Property assessment scoring | The deck lists six criteria (physical quality, amenities, location, safety, reputation, operations). No scale or pass mark is given. | Each criterion is scored 1–5 for reference only. No pass/fail is computed. |

## 7. Implementation plan
1. Requirements (this doc), module list, roles & permissions matrix.
2. Architecture: folder structure, service contracts, mock/REST switch.
3. Design system: tokens, UI primitives, common components.
4. Public website → Customer portal (incl. booking wizard) → Admin dashboard (all modules) → Partner portal.
5. Mock services and seed data behind the same TypeScript interfaces as the REST layer.
6. REST API contract for the Spring Boot developer.
7. Type-check, build, unit tests for the integrity rules, responsive pass.
8. Handover docs: architecture, install, environment, testing checklist, backend integration guide.
