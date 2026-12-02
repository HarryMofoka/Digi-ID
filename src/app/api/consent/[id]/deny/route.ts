import { randomUUID } from 'crypto';
import { NextResponse } from 'next/server';
import { getActiveSession } from '@/server/auth';
import { computeReceiptTxHash, extractClientIp } from '@/server/crypto';
import { appendAuditLog, getStore, persistStore } from '@/server/store';
import type { ConsentReceipt } from '@/types/identity';

/**
 * POST /api/consent/[id]/deny
 * Requires an authenticated CITIZEN session matching the consent request owner.
 */
export async function POST(
  req: Request,
  context: { params: Promise<{ id: string }> }
) {
  const session = await getActiveSession(req);
  if (!session || session.role !== 'CITIZEN') {
    return NextResponse.json(
      { ok: false, error: 'RBAC violation: citizen authentication required to deny consent.' },
      { status: 401 }
    );
  }

  const { id } = await context.params;
  const ip = extractClientIp(req);
  const store = getStore();

  const target = store.requests.find(r => r.id === id);
  if (!target || target.status !== 'PENDING') {
    return NextResponse.json(
      { ok: false, error: 'Consent request is no longer pending.' },
      { status: 404 }
    );
  }

  if (target.citizenId !== session.subjectId) {
    return NextResponse.json(
      { ok: false, error: 'RBAC violation: cannot deny another citizen’s consent request.' },
      { status: 403 }
    );
  }

  const respondedAt = new Date().toISOString();
  const txHash = computeReceiptTxHash(target.id, 'DENIED', respondedAt, target.scope.fields);

  target.status = 'DENIED';
  target.respondedAt = respondedAt;
  target.txHash = txHash;

  const receipt: ConsentReceipt = {
    id: `RCPT-${randomUUID().slice(0, 8).toUpperCase()}`,
    requestId: target.id,
    decision: 'DENIED',
    txHash,
    respondedAt,
  };
  store.receipts.unshift(receipt);
  persistStore();

  const log = appendAuditLog(
    'CONSENT_DENIED',
    `Consent request rejected for ${target.vendor.name}. Data transit blocked.`,
    ip
  );

  return NextResponse.json({ ok: true, request: target, receipt, log });
}
