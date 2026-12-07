# Hostella Living Spaces: Frontend

React + TypeScript frontend for Hostella Living Spaces. It has four interfaces:

* **Public website** (`/`)
* **Resident portal** (`/portal`)
* **Admin dashboard** (`/admin`)
* **Partner portal** (`/partner`)

The Java / Spring Boot backend is developed separately. Until it is ready, the app runs against an in-browser **mock backend** that enforces the same business rules.

> Mock mode is for development and demos only. Payments in mock mode are **simulated** and labelled as such. They never become *verified* without a Finance user's action. Sample people, properties and prices are fictional.

## Quick start

```bash
npm install
npm run dev          # http://localhost:5173. Mock mode; pick a demo account on the login page.
npm test             # unit + flow + route smoke tests (smoke tests need: npm i -D jsdom @testing-library/react)
npm run build        # type-check + production build
```

Connect the real API with `VITE_USE_MOCKS=false` and `VITE_API_BASE_URL=…` (see docs/07).

## Documentation

| Doc | Contents |
|---|---|
| [01 · Requirements analysis](docs/01-requirements-analysis.md) | What the two decks specify, and **pending decisions PD-01 to PD-20** |
| [02 · Module list](docs/02-module-list.md) | Every route and module, with its build status |
| [03 · Roles & permissions](docs/03-roles-permissions.md) | Roles, permission matrix, data-scope rules |
| [04 · Architecture](docs/04-architecture.md) | Folder structure, data flow, process engine, security posture |
| [05 · API contract](docs/05-api-contract.md) | REST endpoints, error format, integrity rules |
| [06 · Backend integration](docs/06-backend-integration.md) | Switching to REST, what the backend must own, integration checklist |
| [07 · Installation & environment](docs/07-installation-environment.md) | Requirements, scripts, env vars, demo accounts, deployment |
| [08 · Testing checklist](docs/08-testing-checklist.md) | Automated suites and the manual QA checklist |

## Stack

Vite · React 19 · TypeScript (strict) · Tailwind CSS v4 · Radix / shadcn-style components · Lucide · React Router 7 · TanStack Query 5 · React Hook Form + Zod · Recharts · Axios · Vitest
