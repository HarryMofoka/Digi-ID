import { createHash, createHmac, randomUUID, timingSafeEqual } from 'crypto';
import type { SecurityAction, SecurityLog } from '../types/identity';

export const GENESIS_HASH =
  '0x0000000000000000000000000000000000000000000000000000000000000000';

/**
 * Ephemeral fallback secret generated per process when VERIGATE_SIGNING_SECRET
 * is not explicitly configured in environment variables.
 */
const PROCESS_FALLBACK_SECRET = randomUUID() + '-' + randomUUID();

function getSigningSecret(): string {
  return process.env.VERIGATE_SIGNING_SECRET || PROCESS_FALLBACK_SECRET;
}

/**
 * Computes a real SHA-256 hash chaining the previous ledger hash with
 * timestamp, action, details, and client IP metadata.
 */
export function computeSha256ChainHash(
  prevHash: string,
  timestamp: string,
  action: SecurityAction,
  details: string,
  ipAddress: string
): string {
  const payload = `${prevHash}|${timestamp}|${action}|${details}|${ipAddress}`;
  const digest = createHash('sha256').update(payload, 'utf8').digest('hex').toUpperCase();
  return `0x${digest}`;
}

/**
 * Computes a deterministic SHA-256 consent receipt transaction hash.
 */
export function computeReceiptTxHash(
  requestId: string,
  decision: 'APPROVED' | 'DENIED',
  respondedAt: string,
  fields: string[]
): string {
  const payload = `${requestId}|${decision}|${respondedAt}|${[...fields].sort().join(',')}`;
  const digest = createHash('sha256').update(payload, 'utf8').digest('hex').toUpperCase();
  return `0x${digest}`;
}

/**
 * Signs a registry attribute payload with HMAC-SHA256 so relying parties can
 * attest the attribute originated from an authorized VeriGate connector.
 */
export function signAttributePayload(
  registryId: string,
  citizenId: string,
  fieldId: string,
  valueMasked: string,
  verifiedAt: string
): string {
  const payload = `${registryId}|${citizenId}|${fieldId}|${valueMasked}|${verifiedAt}`;
  return createHmac('sha256', getSigningSecret()).update(payload, 'utf8').digest('hex');
}

export interface StreamTokenClaims {
  tokenId: string;
  requestId: string;
  citizenId: string;
  vendorId: string;
  fields: string[];
  exp: number; // Unix epoch ms
}

/**
 * Issues a compact HMAC-SHA256 signed ephemeral stream token.
 */
export function signStreamToken(claims: StreamTokenClaims): string {
  const body = Buffer.from(JSON.stringify(claims), 'utf8').toString('base64url');
  const sig = createHmac('sha256', getSigningSecret()).update(body, 'utf8').digest('base64url');
  return `${body}.${sig}`;
}

/**
 * Verifies a signed ephemeral stream token signature and expiration timestamp.
 */
export function verifyStreamToken(token: string): StreamTokenClaims | null {
  const parts = token.split('.');
  if (parts.length !== 2) return null;
  const [body, sig] = parts;

  const expectedSig = createHmac('sha256', getSigningSecret())
    .update(body, 'utf8')
    .digest('base64url');

  const sigBuf = Buffer.from(sig, 'utf8');
  const expectedBuf = Buffer.from(expectedSig, 'utf8');
  if (sigBuf.length !== expectedBuf.length || !timingSafeEqual(sigBuf, expectedBuf)) {
    return null;
  }

  try {
    const claims = JSON.parse(Buffer.from(body, 'base64url').toString('utf8')) as StreamTokenClaims;
    if (!claims.tokenId || !claims.requestId || !claims.exp || Date.now() >= claims.exp) {
      return null;
    }
    return claims;
  } catch {
    return null;
  }
}

/**
 * Extracts the client IP address from standard proxy/HTTP headers without
 * falling back to hardcoded mock LAN addresses.
 */
export function extractClientIp(req?: Request): string {
  if (!req) return 'server-internal';
  const forwarded = req.headers.get('x-forwarded-for');
  if (forwarded) {
    const first = forwarded.split(',')[0]?.trim();
    if (first) return first;
  }
  const realIp = req.headers.get('x-real-ip') || req.headers.get('cf-connecting-ip');
  if (realIp?.trim()) return realIp.trim();
  return '127.0.0.1';
}

/**
 * Walks the audit log chain from oldest to newest, verifying every SHA-256 hash
 * and prevHash link matches the recomputed digest.
 */
export function verifyAuditChain(logsNewestFirst: SecurityLog[]): boolean {
  if (logsNewestFirst.length === 0) return true;
  const chronological = [...logsNewestFirst].reverse();
  let expectedPrev = GENESIS_HASH;

  for (const entry of chronological) {
    if (entry.prevHash && entry.prevHash !== expectedPrev) {
      return false;
    }
    const recomputed = computeSha256ChainHash(
      expectedPrev,
      entry.timestamp,
      entry.action,
      entry.details,
      entry.ipAddress || '127.0.0.1'
    );
    if (entry.hash !== recomputed) {
      return false;
    }
    expectedPrev = entry.hash;
  }

  return true;
}
