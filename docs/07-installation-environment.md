# 07 · Installation & Environment Guide

## Requirements

* Node.js **20.19+ or 22.12+** (needed by Vite 8)
* npm 10+

## Install and run

```bash
npm install
cp .env.example .env.local   # optional: the defaults run in mock mode
npm run dev                  # http://localhost:5173
```

| Script | Purpose |
|---|---|
| `npm run dev` | Development server with hot reload |
| `npm run typecheck` | TypeScript, strict, no emit |
| `npm test` | Vitest: unit, mock-backend flow and route smoke tests |
| `npm run build` | Type-check + production build to `dist/` |
| `npm run preview` | Serve the production build locally |

The route smoke test needs the dev dependencies `jsdom` and `@testing-library/react`:

```bash
npm i -D jsdom @testing-library/react
```

## Environment variables

All variables are **public**: Vite inlines them into the JavaScript bundle. Never put secrets, API keys or passwords in them.

| Variable | Default | Description |
|---|---|---|
| `VITE_API_BASE_URL` | `http://localhost:8080/api/v1` | Spring Boot API base URL, with no trailing slash. |
| `VITE_USE_MOCKS` | `true` | `true` = in-browser mock backend with sample data (development and demos only). `false` = real REST API. **Must be `false` in production.** |
| `VITE_MOCK_LATENCY_MS` | `350` | Simulated latency for mock calls, so loading states are visible. |
| `VITE_SUPPORT_EMAIL` | `support@example.com` | Shown in the footer, contact page and error states. Placeholder until the business provides one. |
| `VITE_SUPPORT_PHONE` | `+91 00000 00000` | As above. |

Files:

* `.env.example`: template. Copy it to `.env.local` (git-ignored) for local overrides.
* `.env.development`: used by `npm run dev`.
* `.env.test`: used by Vitest (mocks on, zero latency).
* Production: set the variables in the CI/CD build step.

## Mock mode demo accounts

Mock mode only: no password is checked or stored. Pick an account on the login page.

| Role | Email |
|---|---|
| Super Admin | `superadmin@hostella.test` |
| Admin | `admin@hostella.test` |
| Operations Manager | `ops@hostella.test` |
| Sales Manager | `salesmanager@hostella.test` |
| Sales Executive | `sales@hostella.test` |
| Customer Support | `support@hostella.test` |
| Finance Manager | `finance@hostella.test` |
| Property Manager | `propertymanager@hostella.test` |
| Partner user | `partner@maple.test` |
| Resident | `resident@hostella.test` |

All sample data (people, properties, prices, cities) is **fictional** and is regenerated relative to today on each page load. Changes last until a reload.

## Deploying

`dist/` is a static single-page app. Configure the host to:

* rewrite every unknown path to `/index.html` (client-side routing);
* serve `/assets/*` with long-lived cache headers (file names are hashed), and `index.html` with `no-cache`;
* send security headers: `Content-Security-Policy` (allow `connect-src` to the API origin and the gateway), `X-Content-Type-Options: nosniff`, `Referrer-Policy: strict-origin-when-cross-origin`, `frame-ancestors 'none'`;
* use HTTPS only (the refresh cookie is `Secure`).
