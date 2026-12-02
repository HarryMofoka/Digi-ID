# VeriGate — Zero-Storage Federated Digital Identity Wallet

VeriGate is an ephemeral, consent-driven digital identity gateway designed around **POPIA** and **GDPR** data-minimization principles. Citizens authorize scoped, short-lived attribute streams directly from authoritative registries (Home Affairs, SAPS, Education, Financial Bureau, DMV) without persisting raw citizen PII at rest.

## Key Features

- **Zero-Persistent-PII Architecture**: Operational metadata (consent requests, receipts, registry link states, stream leases, and SHA-256 audit logs) is persisted without storing raw citizen PII.
- **AI Privacy Guardian**: Server-side policy engine (`POST /api/privacy/analyze`) inspects every incoming request across `EMPLOYER`, `HOSPITAL`, `FINANCIAL`, `GOVERNMENT`, and `OTHER` categories, flagging overreach and recommending minimized scopes.
- **SHA-256 Hash-Chained Audit Ledger**: Every authentication, consent decision, stream issuance, and revocation is hashed with Node.js `crypto` SHA-256 over the preceding block hash and verified via `verifyAuditChain`.
- **RBAC Route Isolation**:
  - `/wallet` — Authenticated Citizen Identity Wallet (HTTP-only session cookie, 2-minute inactivity timeout, registry toggles, active stream revocation, and consent modal).
  - `/vendor` — Authenticated Relying-Party Vendor Portal (API key / HMAC payload authentication, trust-score & verification badges, and live ephemeral stream reader).
- **WebAuthn Step-Up & PIN Fallback**: Consent approvals request a server-issued cryptographic challenge (`POST /api/auth/webauthn/challenge`) verified via WebAuthn `PublicKeyCredential` or security PIN fallback (`POST /api/auth/webauthn/verify`).
- **Ephemeral Server-Verified Streams**: Approved leases mint HMAC-SHA256 tokens bound to exact scopes and `expiresAt` enforced server-side on `GET /api/streams/[token]`, immediately revoked on expiration or registry disconnection.

## Tech Stack

- **Framework**: Next.js 15 (App Router & Route Handlers), React 19, TypeScript 5
- **Styling & UI**: Tailwind CSS 3, Framer Motion, Lucide React
- **Security & Persistence**: Node.js `crypto` (SHA-256 / HMAC-SHA256), HTTP-only cookies, JSON WAL store (`.verigate-data/`) + SQL migration schema (`db/migrations/001_init.sql`)
- **Quality & Testing**: ESLint (`next/core-web-vitals`, `next/typescript`), Vitest + React Testing Library, Playwright E2E, GitHub Actions CI

## Local Development Setup

1. **Install dependencies**:
   ```bash
   npm ci
   ```

2. **Optional environment configuration**:
   Copy `.env.example` to `.env.local` to customize cryptographic secrets, registry endpoints, or external AI policy services. All settings have safe sandbox defaults out of the box:
   ```bash
   cp .env.example .env.local
   ```

3. **Run the development server**:
   ```bash
   npm run dev
   ```
   Open [http://localhost:3000](http://localhost:3000) in your browser.

### Sandbox Credentials

- **Citizen Wallet (`/wallet`)**:
  - Citizen ID: `CIT-890712-4084`
  - Vault Security PIN: `408489`
- **Vendor Portal (`/vendor`)**:
  - `v-primehire` (PrimeHire Recruiters, Verified): `vg_key_primehire_92a4`
  - `v-metrohosp` (Metro General Hospital, Verified): `vg_key_metrohosp_98b1`
  - `v-capitalbk` (Capital Trust Bank, Verified): `vg_key_capitalbk_95c7`
  - `v-securedrv` (SecureDrive Insurance, Unverified): `vg_key_securedrv_89d3`

## Available Scripts

| Script | Description |
| --- | --- |
| `npm run dev` | Start Next.js development server |
| `npm run build` | Create optimized production build |
| `npm run start` | Serve production build |
| `npm run lint` | Run ESLint non-interactively (`next lint`) |
| `npm run typecheck` | Run TypeScript compiler check (`tsc --noEmit`) |
| `npm test` | Run Vitest unit & component test suite |
| `npm run test:e2e` | Run Playwright end-to-end smoke tests |

## Project Structure

```text
├── db/migrations/001_init.sql       # Relational schema for non-PII operational store
├── docs/ARCHITECTURE.md             # System architecture & audit remediation summary
├── e2e/smoke.spec.ts                # Playwright E2E smoke tests
├── src/
│   ├── __tests__/                   # Vitest + React Testing Library tests
│   ├── app/
│   │   ├── api/                     # Route handlers (auth, consent, streams, registries, audit, privacy)
│   │   ├── contact/                 # Contact & vendor onboarding route
│   │   ├── privacy/                 # Privacy policy route
│   │   ├── security/                # Security architecture route
│   │   ├── terms/                   # Terms of service route
│   │   ├── vendor/                  # Authenticated Relying-Party Vendor Portal
│   │   └── wallet/                  # Authenticated Citizen Identity Wallet
│   ├── components/                  # Dashboard, ConsentNotification, VendorPortal, landing UI
│   ├── context/WalletContext.tsx    # Client wallet state & API synchronization
│   ├── hooks/useAuthSession.ts      # Server-backed session & inactivity timer hook
│   ├── server/                      # Crypto, auth/RBAC, policy engine, store, registry adapters
│   └── types/identity.ts            # Shared domain TypeScript interfaces
└── .github/workflows/ci.yml         # Automated CI pipeline
```

## Deployment

Set `VERIGATE_AUTH_SECRET`, `VERIGATE_SIGNING_SECRET`, `NEXT_PUBLIC_SITE_URL`, and optionally `VERIGATE_DATA_DIR` / live registry endpoints in your hosting provider, then build and run:

```bash
npm ci
npm run build
npm run start
```
