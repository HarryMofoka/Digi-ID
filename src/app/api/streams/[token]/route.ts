import { NextResponse } from 'next/server';
import { DATA_FIELD_CATALOG } from '@/server/catalog';
import { extractClientIp, verifyStreamToken } from '@/server/crypto';
import { fetchScopedAttributesFromRegistries } from '@/server/registries/adapters';
import { appendAuditLog, getStore, persistStore } from '@/server/store';

export const dynamic = 'force-dynamic';

/**
 * GET /api/streams/[token]
 * Verifies the HMAC-signed stream token, enforces server-side expiresAt and
 * revocation status, checks connected registries, and streams signed attributes
 * directly from registry adapters without storing PII.
 */
export async function GET(
  req: Request,
  context: { params: Promise<{ token: string }> }
) {
  const { token } = await context.params;
  const ip = extractClientIp(req);
  const claims = verifyStreamToken(token);

  if (!claims) {
    return NextResponse.json(
      { ok: false, error: 'Stream token is invalid or expired.' },
      { status: 401 }
    );
  }

  const store = getStore();
  const lease = store.streamLeases.find(l => l.tokenId === claims.tokenId);

  if (!lease || lease.revoked) {
    return NextResponse.json(
      { ok: false, error: 'Stream lease has been revoked.' },
      { status: 403 }
    );
  }

  if (new Date(lease.expiresAt).getTime() <= Date.now()) {
    lease.revoked = true;
    lease.revokedReason = 'EXPIRED';
    persistStore();
    appendAuditLog(
      'SESSION_TIMEOUT',
      `Authorization lease expired for ${lease.vendorName}. Ephemeral stream closed and memory cells cleared.`,
      ip
    );
    return NextResponse.json(
      { ok: false, error: 'Stream lease has expired.' },
      { status: 410 }
    );
  }

  const connectedRegistryIds = new Set(
    store.registries.filter(r => r.status === 'CONNECTED').map(r => r.id)
  );

  // Enforce registry status for every field in the lease
  for (const fieldId of lease.fields) {
    const fieldMeta = DATA_FIELD_CATALOG.find(f => f.id === fieldId);
    if (fieldMeta && !connectedRegistryIds.has(fieldMeta.registryId)) {
      return NextResponse.json(
        {
          ok: false,
          error: `Stream blocked: authoritative registry "${fieldMeta.registryId}" is disconnected.`,
        },
        { status: 403 }
      );
    }
  }

  const attributes = await fetchScopedAttributesFromRegistries(
    lease.citizenId,
    lease.fields,
    connectedRegistryIds,
    DATA_FIELD_CATALOG
  );

  return NextResponse.json({
    ok: true,
    requestId: lease.requestId,
    vendorName: lease.vendorName,
    expiresAt: lease.expiresAt,
    attributes,
  });
}

/**
 * DELETE /api/streams/[token]
 * Immediately revokes an active ephemeral stream lease by token or requestId.
 */
export async function DELETE(
  req: Request,
  context: { params: Promise<{ token: string }> }
) {
  const { token } = await context.params;
  const ip = extractClientIp(req);
  const store = getStore();

  const lease = store.streamLeases.find(
    l => !l.revoked && (l.token === token || l.requestId === token || l.tokenId === token)
  );

  if (!lease) {
    return NextResponse.json(
      { ok: false, error: 'Active stream lease not found.' },
      { status: 404 }
    );
  }

  lease.revoked = true;
  lease.revokedReason = 'USER_REVOKED';
  persistStore();

  const log = appendAuditLog(
    'SESSION_TIMEOUT',
    `Ephemeral stream for ${lease.vendorName} (${lease.requestId}) revoked on demand by citizen.`,
    ip
  );

  return NextResponse.json({ ok: true, requestId: lease.requestId, log });
}
