# Central Hospital — Emergency Department (UGD) Management System

A modular monolithic **Unit Gawat Darurat (UGD)** hospital information system built with **Next.js (App Router)**, **TypeScript**, **SQLite + Drizzle ORM**, **Tailwind CSS**, **Zod**, **WAHA (WhatsApp HTTP API)**, and **Model Context Protocol (MCP)**.

## Development status

**Early prototype — fictional data only. Not approved for clinical use.** The initial archive contains a dashboard, patient list/create API, partial encounter services, schema and seed data, and draft integration adapters. Complete module pages, full CRUD, clinical workflow, guideline UI, verified WhatsApp delivery, and production security are outstanding. Do not deploy with actual patient data. MCP is disabled by default.

## Quick Start (Node.js 22)

```bash
cp .env.example .env
npm install
npm run db:generate
npm run db:migrate
npm run db:seed
npm run dev
```

Open `http://localhost:3000` and sign in with one of the fictional demonstration accounts created by the seed script.

## Demo Accounts (Development Only)

| Role | Email | Password |
|---|---|---|
| System Administrator | `admin@centralhospital.local` | `Hospital123!` |
| Registration Officer | `registration@centralhospital.local` | `Hospital123!` |
| Triage Nurse | `triage@centralhospital.local` | `Hospital123!` |
| Emergency Doctor | `doctor@centralhospital.local` | `Hospital123!` |
| Emergency Nurse | `nurse@centralhospital.local` | `Hospital123!` |
| Pharmacist | `pharmacist@centralhospital.local` | `Hospital123!` |
| Laboratory Staff | `lab@centralhospital.local` | `Hospital123!` |
| Radiology Staff | `radiology@centralhospital.local` | `Hospital123!` |
| Billing Officer | `billing@centralhospital.local` | `Hospital123!` |
| ED Manager | `manager@centralhospital.local` | `Hospital123!` |

> **Security Note:** All demonstration data is strictly fictional. Never use real patient information in development. Change default credentials and set a strong `SESSION_SECRET` before any deployment.

## Architecture

Modular monolith under `src/modules/` with clean separation between domain validation, database repositories, business services, API route handlers, and UI pages. See `docs/` for complete technical documentation.

## Scripts

- `npm run dev` — Start development server
- `npm run build` — Production build
- `npm run typecheck` — Strict TypeScript check
- `npm run lint` — ESLint check
- `npm test` — Run Vitest automated tests
- `npm run db:generate` — Generate Drizzle migrations
- `npm run db:migrate` — Apply SQLite migrations
- `npm run db:seed` — Seed fictional hospital data
- `npm run mcp:start` — Start the MCP stdio server

### Verification of initial import

- TypeScript and five original unit tests pass.
- Initial migration generated and SQL schema validated against SQLite (18 tables).
- Use Node.js 22 as the recommended version. After rebuilding the native SQLite binding, database migration, repeatable demo seeding, linting, and the production build passed in the import environment.
- Local HTTP smoke checks passed: health endpoint connected to the database, unauthenticated dashboard redirected to login, patient API returned 401, and sign-in page rendered. Full clinical workflow and browser-based sign-in tests remain outstanding.
- No live WhatsApp or external agent connection has been verified.
