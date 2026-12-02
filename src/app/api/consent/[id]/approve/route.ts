import { randomUUID } from 'crypto';
import { NextResponse } from 'next/server';
import { getActiveSession, verifyStepUpToken } from '@/server/auth';
import { DATA_FIELD_CATALOG } from '@/server/catalog';
import { computeReceiptTxHash, extractClientIp, signStreamToken } from '@/server/crypto';
import { appendAuditLog, getStore, persistStore, type PersistedStreamLease } from '@/server/store';
import type { ActiveDataStream, ConsentReceipt } from '@/types/identity';

/**
 * POST /api/consent/[id]/approve
 * Requires an authenticated CITIZEN session and a server-verified WebAuthn or
 * PIN fallback stepUpToken before issuing an ephemeral stream lease.
 */
export async function POST(
  req: Request,
  context: { params: Promise<{ id: string }> }
) {
  const session = await getActiveSession(req);
  if (!session || session.role !== 'CITIZEN') {
    return NextResponse.json(
      { ok: false, error: 'RBAC violation: citizen authentication required to approve consent.' },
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
      { ok: false, error: 'RBAC violation: cannot approve another citizen’s consent request.' },
      { status: 403 }
    );
  }

  if (new Date(target.expiresAt).getTime() <= Date.now()) {
    target.status = 'EXPIRED';
    persistStore();
    return NextResponse.json(
      { ok: false, error: 'Consent request has expired.' },
      { status: 410 }
    );
  }

  let body: { approvedFields?: string[]; stepUpToken?: string; assertionType?: string } = {};
  try {
    body = (await req.json()) as {
      approvedFields?: string[];
      stepUpToken?: string;
      assertionType?: string;
    };
  } catch {
    return NextResponse.json(
      { ok: false, error: 'Missing step-up verification payload.' },
      { status: 400 }
    );
  }

  const stepUpClaims = body.stepUpToken
    ? verifyStepUpToken(body.stepUpToken, session.subjectId)
    : null;
  if (!stepUpClaims) {
    return NextResponse.json(
      { ok: false, error: 'Biometric / Passkey step-up assertion is missing or invalid.' },
      { status: 401 }
    );
  }

  const finalFields =
    Array.isArray(body.approvedFields) && body.approvedFields.length > 0
      ? body.approvedFields.filter(f => target.scope.fields.includes(f))
      : target.scope.fields;

  if (finalFields.length === 0) {
    return NextResponse.json(
      { ok: false, error: 'At least one valid field must be approved.' },
      { status: 400 }
    );
  }

  const disconnectedNames = new Set<string>();
  for (const fieldId of finalFields) {
    const fieldMeta = DATA_FIELD_CATALOG.find(f => f.id === fieldId);
    if (!fieldMeta) continue;
    const registry = store.registries.find(r => r.id === fieldMeta.registryId);
    if (registry && registry.status === 'DISCONNECTED') {
      disconnectedNames.add(registry.name);
    }
  }

  if (disconnectedNames.size > 0) {
    const names = Array.from(disconnectedNames).join(', ');
    appendAuditLog(
      'CONSENT_DENIED',
      `Approval blocked for ${target.vendor.name}: disconnected registry (${names}).`,
      ip
    );
    return NextResponse.json(
      { ok: false, error: `Cannot stream fields from disconnected registry: ${names}.` },
      { status: 403 }
    );
  }

  const respondedAt = new Date().toISOString();
  const txHash = computeReceiptTxHash(target.id, 'APPROVED', respondedAt, finalFields);
  const expMs = Date.now() + target.scope.durationMinutes * 60_000;
  const streamExpiresAt = new Date(expMs).toISOString();
  const tokenId = `STR-${randomUUID()}`;

  const token = signStreamToken({
    tokenId,
    requestId: target.id,
    citizenId: target.citizenId,
    vendorId: target.vendor.id,
    fields: finalFields,
    exp: expMs,
  });

  target.status = 'APPROVED';
  target.respondedAt = respondedAt;
  target.txHash = txHash;
  target.scope = {
    ...target.scope,
    fields: finalFields,
  };

  const receipt: ConsentReceipt = {
    id: `RCPT-${randomUUID().slice(0, 8).toUpperCase()}`,
    requestId: target.id,
    decision: 'APPROVED',
    txHash,
    respondedAt,
    assertionType: stepUpClaims.assertionType,
  };
  store.receipts.unshift(receipt);

  const lease: PersistedStreamLease = {
    tokenId,
    token,
    requestId: target.id,
    citizenId: target.citizenId,
    vendorId: target.vendor.id,
    vendorName: target.vendor.name,
    fields: finalFields,
    issuedAt: respondedAt,
    expiresAt: streamExpiresAt,
    revoked: false,
  };
  store.streamLeases.unshift(lease);
  persistStore();

  appendAuditLog(
    'CONSENT_GRANTED',
    `Consent approved for ${target.vendor.name}. Verified via ${stepUpClaims.assertionType}. Stream authorized for ${target.scope.durationMinutes} minutes. Shared ${finalFields.length} fields. Receipt: ${txHash.slice(0, 14)}…`,
    ip
  );
  appendAuditLog(
    'DATA_STREAMED',
    `Ephemeral gate stream issued to ${target.vendor.name} for authorized fields: [${finalFields.join(', ')}]. No local copy saved.`,
    ip
  );

  const activeStream: ActiveDataStream = {
    requestId: target.id,
    vendorId: target.vendor.id,
    vendorName: target.vendor.name,
    fields: finalFields,
    expiresAt: streamExpiresAt,
    streamToken: token,
  };

  return NextResponse.json({
    ok: true,
    request: target,
    receipt,
    activeStream,
  });
}
