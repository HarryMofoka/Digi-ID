import { NextResponse } from 'next/server';
import { extractClientIp } from '@/server/crypto';
import { appendAuditLog, getLedgerVerificationStatus, getStore } from '@/server/store';
import type { SecurityAction } from '@/types/identity';

export const dynamic = 'force-dynamic';

/**
 * GET /api/audit-logs
 * Queries append-only audit logs with optional action/search filtering and
 * returns server-computed SHA-256 chain integrity verification.
 */
export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const action = searchParams.get('action') || 'ALL';
  const query = (searchParams.get('q') || '').trim().toLowerCase();

  const store = getStore();
  const filtered = store.auditLogs.filter(log => {
    const matchesAction = action === 'ALL' || log.action === action;
    const matchesQuery =
      !query ||
      log.details.toLowerCase().includes(query) ||
      log.action.toLowerCase().includes(query) ||
      log.hash.toLowerCase().includes(query);
    return matchesAction && matchesQuery;
  });

  return NextResponse.json({
    ok: true,
    logs: filtered,
    chainVerified: getLedgerVerificationStatus(),
    totalCount: store.auditLogs.length,
  });
}

/**
 * POST /api/audit-logs
 * Appends an authenticated/session event to the SHA-256 hash-chained ledger
 * using the real request IP address.
 */
export async function POST(req: Request) {
  try {
    const body = (await req.json()) as {
      action?: SecurityAction;
      details?: string;
    };

    if (!body.action || !body.details?.trim()) {
      return NextResponse.json(
        { ok: false, error: 'Audit log action and details are required.' },
        { status: 400 }
      );
    }

    const ip = extractClientIp(req);
    const log = appendAuditLog(body.action, body.details.trim(), ip);

    return NextResponse.json(
      { ok: true, log, chainVerified: getLedgerVerificationStatus() },
      { status: 201 }
    );
  } catch {
    return NextResponse.json(
      { ok: false, error: 'Malformed audit log payload.' },
      { status: 400 }
    );
  }
}
