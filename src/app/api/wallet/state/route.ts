import { NextResponse } from 'next/server';
import { getActiveSession } from '@/server/auth';
import { DATA_FIELD_CATALOG, KNOWN_CITIZENS } from '@/server/catalog';
import { extractClientIp } from '@/server/crypto';
import {
  getLedgerVerificationStatus,
  getStore,
  sweepExpiredLeasesAndRequests,
} from '@/server/store';
import type { ActiveDataStream } from '@/types/identity';

export const dynamic = 'force-dynamic';

/**
 * GET /api/wallet/state
 * Enforces RBAC:
 * - Unauthenticated callers receive 401.
 * - CITIZEN sessions receive their full wallet state, requests, registries, and audit ledger.
 * - VENDOR sessions receive only vendor metadata, field catalog, and streams scoped to their vendorId.
 */
export async function GET(req: Request) {
  const session = await getActiveSession(req);
  if (!session) {
    return NextResponse.json(
      { ok: false, authenticated: false, error: 'Authentication required.' },
      { status: 401 }
    );
  }

  const ip = extractClientIp(req);
  sweepExpiredLeasesAndRequests(ip);

  const store = getStore();

  if (session.role === 'VENDOR') {
    const vendorStreams: ActiveDataStream[] = store.streamLeases
      .filter(
        lease =>
          !lease.revoked &&
          lease.vendorId === session.subjectId &&
          new Date(lease.expiresAt).getTime() > Date.now()
      )
      .map(lease => ({
        requestId: lease.requestId,
        vendorId: lease.vendorId,
        vendorName: lease.vendorName,
        fields: lease.fields,
        expiresAt: lease.expiresAt,
        streamToken: lease.token,
      }));

    return NextResponse.json({
      ok: true,
      role: 'VENDOR',
      subjectId: session.subjectId,
      vendors: store.vendors,
      registries: store.registries,
      availableFields: DATA_FIELD_CATALOG,
      activeStreams: vendorStreams,
    });
  }

  const activeCitizen =
    KNOWN_CITIZENS.find(c => c.id === session.subjectId) || KNOWN_CITIZENS[0];

  const activeStreams: ActiveDataStream[] = store.streamLeases
    .filter(
      lease =>
        !lease.revoked &&
        lease.citizenId === activeCitizen.id &&
        new Date(lease.expiresAt).getTime() > Date.now()
    )
    .map(lease => ({
      requestId: lease.requestId,
      vendorId: lease.vendorId,
      vendorName: lease.vendorName,
      fields: lease.fields,
      expiresAt: lease.expiresAt,
      streamToken: lease.token,
    }));

  return NextResponse.json({
    ok: true,
    role: 'CITIZEN',
    citizen: activeCitizen,
    knownCitizens: KNOWN_CITIZENS,
    vendors: store.vendors,
    registries: store.registries,
    requests: store.requests.filter(r => r.citizenId === activeCitizen.id),
    logs: store.auditLogs,
    activeStreams,
    availableFields: DATA_FIELD_CATALOG,
    chainVerified: getLedgerVerificationStatus(),
  });
}
