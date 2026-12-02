-- VeriGate Zero-Storage Identity Gateway — Database Schema Migration 001
-- Compliance: Zero persistent citizen PII at rest.
-- Stores only operational metadata, verified vendor descriptors, consent receipts,
-- registry connection states, ephemeral stream leases, and append-only SHA-256 audit logs.

CREATE TABLE IF NOT EXISTS vendors (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  category TEXT NOT NULL CHECK (category IN ('EMPLOYER', 'HOSPITAL', 'FINANCIAL', 'GOVERNMENT', 'OTHER')),
  trust_score INTEGER NOT NULL CHECK (trust_score >= 0 AND trust_score <= 100),
  verified BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS registry_links (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  status TEXT NOT NULL CHECK (status IN ('CONNECTED', 'DISCONNECTED')),
  category TEXT NOT NULL CHECK (category IN ('HEALTH', 'EDUCATION', 'FINANCE', 'GOVERNMENT')),
  logo_type TEXT NOT NULL,
  last_sync TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS consent_requests (
  id TEXT PRIMARY KEY,
  citizen_id TEXT NOT NULL,
  vendor_id TEXT NOT NULL REFERENCES vendors(id),
  reason TEXT NOT NULL,
  duration_minutes INTEGER NOT NULL CHECK (duration_minutes > 0),
  requested_fields_json TEXT NOT NULL,
  approved_fields_json TEXT,
  status TEXT NOT NULL CHECK (status IN ('PENDING', 'APPROVED', 'DENIED', 'EXPIRED')),
  ai_risk_score INTEGER NOT NULL,
  ai_risk_level TEXT NOT NULL CHECK (ai_risk_level IN ('LOW', 'MEDIUM', 'HIGH')),
  ai_analysis_json TEXT NOT NULL,
  requested_at TIMESTAMP NOT NULL,
  expires_at TIMESTAMP NOT NULL,
  responded_at TIMESTAMP
);

CREATE TABLE IF NOT EXISTS consent_receipts (
  id TEXT PRIMARY KEY,
  request_id TEXT NOT NULL UNIQUE REFERENCES consent_requests(id),
  decision TEXT NOT NULL CHECK (decision IN ('APPROVED', 'DENIED')),
  tx_hash TEXT NOT NULL,
  assertion_type TEXT,
  responded_at TIMESTAMP NOT NULL
);

CREATE TABLE IF NOT EXISTS ephemeral_stream_tokens (
  token_id TEXT PRIMARY KEY,
  request_id TEXT NOT NULL REFERENCES consent_requests(id),
  citizen_id TEXT NOT NULL,
  vendor_id TEXT NOT NULL REFERENCES vendors(id),
  fields_json TEXT NOT NULL,
  issued_at TIMESTAMP NOT NULL,
  expires_at TIMESTAMP NOT NULL,
  revoked BOOLEAN NOT NULL DEFAULT FALSE,
  revoked_reason TEXT
);

-- Append-only tamper-evident audit ledger (SHA-256 hash-chained)
CREATE TABLE IF NOT EXISTS audit_logs (
  id TEXT PRIMARY KEY,
  seq INTEGER NOT NULL UNIQUE,
  timestamp TIMESTAMP NOT NULL,
  action TEXT NOT NULL,
  details TEXT NOT NULL,
  prev_hash TEXT NOT NULL,
  hash TEXT NOT NULL,
  ip_address TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_consent_requests_citizen ON consent_requests(citizen_id, status);
CREATE INDEX IF NOT EXISTS idx_stream_tokens_expiry ON ephemeral_stream_tokens(expires_at, revoked);
CREATE INDEX IF NOT EXISTS idx_audit_logs_seq ON audit_logs(seq DESC);
