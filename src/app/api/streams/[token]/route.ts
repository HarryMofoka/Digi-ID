import { NextResponse } from 'next/server';
import { getActiveSession, VENDOR_API_CREDENTIALS } from '@/server/auth';
import { DATA_FIELD_CATALOG } from '@/server/catalog';
import { extractClientIp, verifyStreamToken } from '@/server/crypto';
import { fetchScopedAttributesFromRegistries } from '@/server/registries/adapters';
import { appendAuditLog, getStore, persistStore } from '@/server/store';

export const dynamic = 'force-dynamic';

/**
 * GET /api/streams/[token]
 * Verifies the HMAC-signed stream token, enforces RBAC for the authorized vendor
 * or owning citizen, checks expiresAt & revocation, and streams signed attributes
 * from connected registry adapters.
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

  // Enforce RBAC on stream reads: must match authorized vendor or owning citizen
  const apiKey = req.headers.get('x-vendor-api-key');
  const expectedVendorCreds = VENDOR_API_CREDENTIALS[claims.vendorId];
  const hasMatchingApiKey = Boolean(apiKey && expectedVendorCreds && apiKey === expectedVendorCreds.apiKey);

  if (!hasMatchingApiKey) {
    const session = await getActiveSession(req);
    const isAuthorizedVendor = session?.role === 'VENDOR' && session.subjectId === claims.vendorId;
    const isOwningCitizen = session?.role === 'CITIZEN' && session.subjectId === claims.citizenId;
    if (!isAuthorizedVendor && !isOwningCitizen) {
      return NextResponse.json(
        { ok: false, error: 'RBAC violation: caller is not authorized for this stream lease.' },
        { status: 403 }
      );
    }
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
 * Requires an authenticated CITIZEN session matching the stream's citizenId.
 */
export async function DELETE(
  req: Request,
  context: { params: Promise<{ token: string }> }
) {
  const session = await getActiveSession(req);
  if (!session || session.role !== 'CITIZEN') {
    return NextResponse.json(
      { ok: false, error: 'RBAC violation: citizen authentication required to revoke stream.' },
      { status: 401 }
    );
  }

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

  if (lease.citizenId !== session.subjectId) {
    return NextResponse.json(
      { ok: false, error: 'RBAC violation: cannot revoke another citizen’s stream.' },
      { status: 403 }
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
