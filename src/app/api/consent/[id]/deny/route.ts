import { randomUUID } from 'crypto';
import { NextResponse } from 'next/server';
import { computeReceiptTxHash, extractClientIp } from '@/server/crypto';
import { appendAuditLog, getStore, persistStore } from '@/server/store';
import type { ConsentReceipt } from '@/types/identity';

/**
 * POST /api/consent/[id]/deny
 * Denies a pending consent request and records an immutable SHA-256 receipt.
 */
export async function POST(
  req: Request,
  context: { params: Promise<{ id: string }> }
) {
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
