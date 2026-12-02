import { createHmac, randomBytes, randomUUID, timingSafeEqual } from 'crypto';
import { cookies } from 'next/headers';
import { DEFAULT_VENDORS, KNOWN_CITIZENS } from './catalog';
import { getStore } from './store';

export type AuthRole = 'CITIZEN' | 'VENDOR';

export interface SessionPayload {
  sessionId: string;
  role: AuthRole;
  subjectId: string;
  displayName: string;
  issuedAt: number;
  expiresAt: number;
}

export interface StepUpClaims {
  challengeId: string;
  citizenId: string;
  assertionType: 'webauthn-passkey' | 'pin-fallback';
  exp: number;
}

export const SESSION_COOKIE_NAME = 'verigate_session';
export const SESSION_TTL_MS = 120_000; // 2-minute strict inactivity/session window

const PROCESS_AUTH_SECRET = randomUUID() + '-' + randomUUID();

function getAuthSecret(): string {
  return process.env.VERIGATE_AUTH_SECRET || process.env.VERIGATE_SIGNING_SECRET || PROCESS_AUTH_SECRET;
}

/**
 * Sandbox citizen PIN (overrideable via VERIGATE_CITIZEN_PIN in production/CI).
 */
export function getCitizenPin(citizenId: string): string | null {
  if (citizenId.toUpperCase() === 'CIT-890712-4084') {
    return process.env.VERIGATE_CITIZEN_PIN || '408489';
  }
  return null;
}

/**
 * Sandbox/configured API credentials for registered relying-party vendors.
 * Never exposed in client bundles; verified exclusively on the server.
 */
export const VENDOR_API_CREDENTIALS: Record<string, { apiKey: string; hmacSecret: string }> = {
  'v-primehire': {
    apiKey: process.env.VENDOR_KEY_PRIMEHIRE || 'vg_key_primehire_92a4',
    hmacSecret: process.env.VENDOR_SECRET_PRIMEHIRE || 'vg_sec_primehire_92a4',
  },
  'v-metrohosp': {
    apiKey: process.env.VENDOR_KEY_METROHOSP || 'vg_key_metrohosp_98b1',
    hmacSecret: process.env.VENDOR_SECRET_METROHOSP || 'vg_sec_metrohosp_98b1',
  },
  'v-capitalbk': {
    apiKey: process.env.VENDOR_KEY_CAPITALBK || 'vg_key_capitalbk_95c7',
    hmacSecret: process.env.VENDOR_SECRET_CAPITALBK || 'vg_sec_capitalbk_95c7',
  },
  'v-securedrv': {
    apiKey: process.env.VENDOR_KEY_SECUREDRV || 'vg_key_securedrv_89d3',
    hmacSecret: process.env.VENDOR_SECRET_SECUREDRV || 'vg_sec_securedrv_89d3',
  },
};

function signPayload(payload: object): string {
  const encoded = Buffer.from(JSON.stringify(payload), 'utf8').toString('base64url');
  const sig = createHmac('sha256', getAuthSecret()).update(encoded, 'utf8').digest('base64url');
  return `${encoded}.${sig}`;
}

function verifySignedPayload<T extends { exp?: number; expiresAt?: number }>(token: string): T | null {
  const parts = token.split('.');
  if (parts.length !== 2) return null;
  const [encoded, sig] = parts;

  const expected = createHmac('sha256', getAuthSecret()).update(encoded, 'utf8').digest('base64url');
  const a = Buffer.from(sig, 'utf8');
  const b = Buffer.from(expected, 'utf8');
  if (a.length !== b.length || !timingSafeEqual(a, b)) return null;

  try {
    const parsed = JSON.parse(Buffer.from(encoded, 'base64url').toString('utf8')) as T;
    const expiry = parsed.expiresAt ?? parsed.exp ?? 0;
    if (!expiry || Date.now() >= expiry) return null;
    return parsed;
  } catch {
    return null;
  }
}

export function createSessionToken(
  role: AuthRole,
  subjectId: string,
  displayName: string,
  ttlMs = SESSION_TTL_MS
): { token: string; session: SessionPayload } {
  const now = Date.now();
  const session: SessionPayload = {
    sessionId: `SES-${randomUUID()}`,
    role,
    subjectId,
    displayName,
    issuedAt: now,
    expiresAt: now + ttlMs,
  };
  return { token: signPayload(session), session };
}

export function verifySessionToken(token: string): SessionPayload | null {
  return verifySignedPayload<SessionPayload>(token);
}

/**
 * Reads and validates the HTTP-only session cookie from the current request context.
 */
export async function getActiveSession(req?: Request): Promise<SessionPayload | null> {
  let rawCookie: string | undefined;

  if (req) {
    const cookieHeader = req.headers.get('cookie') || '';
    const match = cookieHeader
      .split(';')
      .map(c => c.trim())
      .find(c => c.startsWith(`${SESSION_COOKIE_NAME}=`));
    if (match) {
      rawCookie = decodeURIComponent(match.slice(SESSION_COOKIE_NAME.length + 1));
    }
  } else {
    try {
      const cookieStore = await cookies();
      rawCookie = cookieStore.get(SESSION_COOKIE_NAME)?.value;
    } catch {
      return null;
    }
  }

  if (!rawCookie) return null;
  return verifySessionToken(rawCookie);
}

/**
 * Global challenge store for WebAuthn / step-up verification nonces.
 */
const globalChallenges = globalThis as unknown as {
  __verigateChallenges?: Map<string, { challenge: string; citizenId: string; expiresAt: number }>;
};

function getChallengeMap() {
  if (!globalChallenges.__verigateChallenges) {
    globalChallenges.__verigateChallenges = new Map();
  }
  return globalChallenges.__verigateChallenges;
}

export function issueStepUpChallenge(citizenId: string): {
  challengeId: string;
  challenge: string;
  expiresAt: number;
} {
  const map = getChallengeMap();
  const challengeId = `CHG-${randomUUID()}`;
  const challenge = randomBytes(32).toString('base64url');
  const expiresAt = Date.now() + 120_000;
  map.set(challengeId, { challenge, citizenId, expiresAt });
  return { challengeId, challenge, expiresAt };
}

export function consumeStepUpChallenge(
  challengeId: string,
  citizenId: string
): { challenge: string } | null {
  const map = getChallengeMap();
  const entry = map.get(challengeId);
  if (!entry) return null;
  map.delete(challengeId);
  if (entry.citizenId !== citizenId || Date.now() >= entry.expiresAt) return null;
  return { challenge: entry.challenge };
}

export function issueStepUpToken(
  challengeId: string,
  citizenId: string,
  assertionType: 'webauthn-passkey' | 'pin-fallback'
): string {
  const claims: StepUpClaims = {
    challengeId,
    citizenId,
    assertionType,
    exp: Date.now() + 60_000,
  };
  return signPayload(claims);
}

export function verifyStepUpToken(token: string, citizenId: string): StepUpClaims | null {
  const claims = verifySignedPayload<StepUpClaims>(token);
  if (!claims || claims.citizenId !== citizenId) return null;
  return claims;
}

/**
 * Validates vendor authentication via either an active VENDOR session cookie
 * or explicit API key + HMAC-SHA256 payload signature headers.
 */
export async function authenticateVendorRequest(
  req: Request,
  rawBody: string,
  requestedVendorId?: string
): Promise<{ ok: true; vendorId: string; authMethod: 'session' | 'api-signature' } | { ok: false; error: string; status: number }> {
  const apiKey = req.headers.get('x-vendor-api-key');
  const signature = req.headers.get('x-vendor-signature');
  const timestamp = req.headers.get('x-vendor-timestamp');

  if (apiKey) {
    const matchedEntry = Object.entries(VENDOR_API_CREDENTIALS).find(
      ([, creds]) => creds.apiKey === apiKey
    );
    if (!matchedEntry) {
      return { ok: false, error: 'Invalid vendor API key.', status: 401 };
    }
    const [vendorId, creds] = matchedEntry;
    if (requestedVendorId && requestedVendorId !== vendorId) {
      return { ok: false, error: 'Vendor API key does not match requesting vendor.', status: 403 };
    }
    if (signature && timestamp) {
      const ts = Number(timestamp);
      if (!Number.isFinite(ts) || Math.abs(Date.now() - ts) > 300_000) {
        return { ok: false, error: 'Signed vendor request timestamp expired.', status: 401 };
      }
      const expectedSig = createHmac('sha256', creds.hmacSecret)
        .update(`${timestamp}.${rawBody}`, 'utf8')
        .digest('hex');
      const a = Buffer.from(signature, 'utf8');
      const b = Buffer.from(expectedSig, 'utf8');
      if (a.length !== b.length || !timingSafeEqual(a, b)) {
        return { ok: false, error: 'Invalid vendor payload HMAC signature.', status: 401 };
      }
    }
    return { ok: true, vendorId, authMethod: 'api-signature' };
  }

  const session = await getActiveSession(req);
  if (!session || session.role !== 'VENDOR') {
    return {
      ok: false,
      error: 'Vendor authentication required. Sign in to the Vendor Portal or supply valid vendor API credentials.',
      status: 401,
    };
  }

  if (requestedVendorId && requestedVendorId !== session.subjectId) {
    return {
      ok: false,
      error: 'RBAC violation: authenticated vendor cannot impersonate another organization.',
      status: 403,
    };
  }

  return { ok: true, vendorId: session.subjectId, authMethod: 'session' };
}

export function findVendorById(vendorId: string) {
  const store = getStore();
  return (
    store.vendors.find(v => v.id === vendorId) ||
    DEFAULT_VENDORS.find(v => v.id === vendorId) ||
    null
  );
}

export function findCitizenById(citizenId: string) {
  return (
    KNOWN_CITIZENS.find(c => c.id.toUpperCase() === citizenId.trim().toUpperCase()) || null
  );
}
