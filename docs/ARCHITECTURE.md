# VeriGate Architecture & Audit Remediation Summary

## 1. High-Level Architecture

VeriGate separates **identity data custody** (retained by authoritative registries) from **consent orchestration** (managed by the citizen inside VeriGate):

1. **Presentation & Role Isolation**:
   - `/` and informational routes (`/privacy`, `/terms`, `/security`, `/contact`) serve static/SSR marketing & compliance documentation.
   - `/wallet` serves the **Citizen Identity Wallet**, guarded by `CITIZEN` role authentication via HTTP-only session cookies and a 2-minute inactivity timeout (`src/hooks/useAuthSession.ts`).
   - `/vendor` serves the **Relying-Party Vendor Portal**, guarded by `VENDOR` role authentication and organization API keys (`src/server/auth.ts`).

2. **Server API & Persistence (`src/app/api/`, `src/server/`)**:
   - **Operational Store (`src/server/store.ts`, `db/migrations/001_init.sql`)**: Persists verified vendor metadata, consent requests/receipts, registry link states, active lease metadata, and append-only audit logs without storing raw citizen PII at rest.
   - **Cryptography (`src/server/crypto.ts`)**: Computes real SHA-256 hash chains across audit ledger entries, deterministic SHA-256 consent receipt hashes, and HMAC-SHA256 signed ephemeral stream tokens.
   - **Registry Connectors (`src/server/registries/adapters.ts`)**: Pluggable `RegistryConnector` adapters for Home Affairs, SAPS, UCT Education, FNB Finance, and DMV. Connected adapters resolve signed masked attributes only when a valid, non-expired, non-revoked stream token is presented to `GET /api/streams/[token]`.
   - **Policy Engine (`src/server/policyEngine.ts`)**: Evaluates consent scopes across all `VendorCategory` values (`EMPLOYER`, `HOSPITAL`, `FINANCIAL`, `GOVERNMENT`, `OTHER`) and supports optional external AI endpoints with deterministic policy fallback.

## 2. Summary of Resolved Audit Issues

- **Issue #1 (Hooks, StrictMode & Enforcement)**: Fixed conditional hook ordering in `ConsentNotification.tsx`, eliminated side effects inside React `setState` updaters in `WalletContext.tsx`, switched `activeStreams` keys to `stream.requestId`, enforced `LinkedRegistry.status === 'CONNECTED'` across request/approval/stream revocation, validated `citizenId`, and added overreach rules + UI recommendations for all vendor categories.
- **Issue #2 (Backend API & SHA-256 Ledger)**: Added Next.js Route Handlers, persistent non-PII store + SQL migration, real Node `crypto` SHA-256 chaining (removing `generateMockHash` and hardcoded IP addresses), server-enforced ephemeral stream tokens, registry adapters, and server-side policy evaluation.
- **Issue #3 (Auth, WebAuthn & RBAC)**: Replaced default-authenticated access with HTTP-only session authentication, integrated WebAuthn (`navigator.credentials.create` / `get`) with PIN fallback, separated `/wallet` and `/vendor` routes with RBAC enforcement, and added vendor credential verification + unverified-vendor warnings.
- **Issue #4 (Navigation, Demo Controls, Theme & A11y/SEO)**: Replaced dead `#` links with working `/privacy`, `/terms`, `/security`, and `/contact` routes using `next/link`, added interactive `denied` state on the landing canvas, converted custom div selectors to accessible dialog/checkbox/switch controls, aligned CSS design tokens, and added OpenGraph/Twitter tags, `robots.ts`, `sitemap.ts`, and `icon.svg`.
- **Issue #5 (DX, Linting, Testing & CI)**: Added `README.md`, `.env.example`, working ESLint config, Vitest + React Testing Library unit/component suites, Playwright E2E smoke tests, and `.github/workflows/ci.yml`.
