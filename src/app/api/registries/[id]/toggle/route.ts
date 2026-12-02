import { NextResponse } from 'next/server';
import { DATA_FIELD_CATALOG } from '@/server/catalog';
import { extractClientIp } from '@/server/crypto';
import { appendAuditLog, getStore, persistStore } from '@/server/store';

/**
 * POST /api/registries/[id]/toggle
 * Toggles a linked registry connection status and revokes any active streams
 * consuming fields from that registry when disconnected.
 */
export async function POST(
  req: Request,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  const ip = extractClientIp(req);
  const store = getStore();

  const registry = store.registries.find(r => r.id === id);
  if (!registry) {
    return NextResponse.json(
      { ok: false, error: `Registry "${id}" not found.` },
      { status: 404 }
    );
  }

  const nextStatus = registry.status === 'CONNECTED' ? 'DISCONNECTED' : 'CONNECTED';
  registry.status = nextStatus;
  registry.lastSync = new Date().toISOString().replace('T', ' ').substring(0, 16);

  const revokedRequestIds: string[] = [];

  if (nextStatus === 'DISCONNECTED') {
    const registryFieldIds = new Set(
      DATA_FIELD_CATALOG.filter(f => f.registryId === id).map(f => f.id)
    );

    for (const lease of store.streamLeases) {
      if (!lease.revoked && lease.fields.some(fId => registryFieldIds.has(fId))) {
        lease.revoked = true;
        lease.revokedReason = `REGISTRY_DISCONNECTED:${id}`;
        revokedRequestIds.push(lease.requestId);
        appendAuditLog(
          'SESSION_TIMEOUT',
          `Active stream for ${lease.vendorName} (${lease.requestId}) immediately revoked because "${registry.name}" was disconnected.`,
          ip
        );
      }
    }
  }

  persistStore();
  appendAuditLog(
    nextStatus === 'CONNECTED' ? 'AUTHENTICATED' : 'CONSENT_DENIED',
    `Registry Source "${registry.name}" has been ${nextStatus.toLowerCase()} by citizen.`,
    ip
  );

  return NextResponse.json({
    ok: true,
    registry,
    revokedRequestIds,
  });
}
