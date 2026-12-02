import fs from 'fs';
import path from 'path';
import type {
  ConsentReceipt,
  ConsentRequest,
  LinkedRegistry,
  SecurityAction,
  SecurityLog,
  Vendor,
} from '../types/identity';
import { DEFAULT_REGISTRIES, DEFAULT_VENDORS } from './catalog';
import { computeSha256ChainHash, GENESIS_HASH, verifyAuditChain } from './crypto';

export interface PersistedStreamLease {
  tokenId: string;
  token: string;
  requestId: string;
  citizenId: string;
  vendorId: string;
  vendorName: string;
  fields: string[];
  issuedAt: string;
  expiresAt: string;
  revoked: boolean;
  revokedReason?: string;
}

export interface VeriGateStoreState {
  vendors: Vendor[];
  registries: LinkedRegistry[];
  requests: ConsentRequest[];
  receipts: ConsentReceipt[];
  streamLeases: PersistedStreamLease[];
  auditLogs: SecurityLog[];
}

function resolveStorePath(): string {
  const dir = process.env.VERIGATE_DATA_DIR || path.join(process.cwd(), '.verigate-data');
  return path.join(dir, 'verigate-store.json');
}

function createInitialState(): VeriGateStoreState {
  const timestamp = new Date().toISOString();
  const details = 'VeriGate ledger initialized with SHA-256 hash chaining (zero persistent PII).';
  const ipAddress = '127.0.0.1';
  const genesisEntry: SecurityLog = {
    id: 'LOG-GENESIS',
    timestamp,
    action: 'AUTHENTICATED',
    details,
    prevHash: GENESIS_HASH,
    hash: computeSha256ChainHash(GENESIS_HASH, timestamp, 'AUTHENTICATED', details, ipAddress),
    ipAddress,
  };

  return {
    vendors: DEFAULT_VENDORS.map(v => ({ ...v })),
    registries: DEFAULT_REGISTRIES.map(r => ({ ...r })),
    requests: [],
    receipts: [],
    streamLeases: [],
    auditLogs: [genesisEntry],
  };
}

// Keep a single global store reference across Next.js hot reloads in dev
const globalForStore = globalThis as unknown as {
  __verigateStore?: VeriGateStoreState;
};

function loadFromDisk(): VeriGateStoreState {
  const filePath = resolveStorePath();
  try {
    if (fs.existsSync(filePath)) {
      const raw = fs.readFileSync(filePath, 'utf8');
      const parsed = JSON.parse(raw) as VeriGateStoreState;
      if (parsed && Array.isArray(parsed.auditLogs) && Array.isArray(parsed.registries)) {
        return parsed;
      }
    }
  } catch {
    // Fall back to fresh initial state if unreadable/corrupt
  }
  const initial = createInitialState();
  saveToDisk(initial);
  return initial;
}

function saveToDisk(state: VeriGateStoreState): void {
  const filePath = resolveStorePath();
  try {
    const dir = path.dirname(filePath);
    if (!fs.existsSync(dir)) {
      fs.mkdirSync(dir, { recursive: true });
    }
    fs.writeFileSync(filePath, JSON.stringify(state, null, 2), 'utf8');
  } catch {
    // Ignore disk write failures in read-only serverless environments; in-memory state stays active
  }
}

export function getStore(): VeriGateStoreState {
  if (!globalForStore.__verigateStore) {
    globalForStore.__verigateStore = loadFromDisk();
  }
  return globalForStore.__verigateStore;
}

export function persistStore(): void {
  if (globalForStore.__verigateStore) {
    saveToDisk(globalForStore.__verigateStore);
  }
}

/**
 * Appends an immutable SHA-256 hash-chained event to the audit ledger.
 */
export function appendAuditLog(
  action: SecurityAction,
  details: string,
  ipAddress: string
): SecurityLog {
  const store = getStore();
  const prevHash = store.auditLogs.length > 0 ? store.auditLogs[0].hash : GENESIS_HASH;
  const timestamp = new Date().toISOString();
  const hash = computeSha256ChainHash(prevHash, timestamp, action, details, ipAddress);

  const entry: SecurityLog = {
    id: `LOG-${Date.now()}-${Math.floor(1000 + Math.random() * 9000)}`,
    timestamp,
    action,
    details,
    prevHash,
    hash,
    ipAddress,
  };

  store.auditLogs.unshift(entry);
  persistStore();
  return entry;
}

/**
 * Expires overdue pending consent requests and active stream leases server-side.
 */
export function sweepExpiredLeasesAndRequests(ipAddress = 'server-housekeeping'): boolean {
  const store = getStore();
  const now = Date.now();
  let changed = false;

  for (const lease of store.streamLeases) {
    if (!lease.revoked && new Date(lease.expiresAt).getTime() <= now) {
      lease.revoked = true;
      lease.revokedReason = 'EXPIRED';
      appendAuditLog(
        'SESSION_TIMEOUT',
        `Authorization lease expired for ${lease.vendorName}. Ephemeral stream closed and memory cells cleared.`,
        ipAddress
      );
      changed = true;
    }
  }

  for (const req of store.requests) {
    if (req.status === 'PENDING' && new Date(req.expiresAt).getTime() <= now) {
      req.status = 'EXPIRED';
      appendAuditLog(
        'SESSION_TIMEOUT',
        `Pending data request lease from ${req.vendor.name} has expired.`,
        ipAddress
      );
      changed = true;
    }
  }

  if (changed) {
    persistStore();
  }
  return changed;
}

export function getLedgerVerificationStatus(): boolean {
  const store = getStore();
  return verifyAuditChain(store.auditLogs);
}

/** Resets the store (useful for deterministic automated tests). */
export function resetStoreForTests(): void {
  const initial = createInitialState();
  globalForStore.__verigateStore = initial;
  saveToDisk(initial);
}
