import { NextResponse } from 'next/server';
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
 * Returns hydrated wallet operational state without storing raw citizen PII at rest.
 */
export async function GET(req: Request) {
  const ip = extractClientIp(req);
  sweepExpiredLeasesAndRequests(ip);

  const store = getStore();
  const activeStreams: ActiveDataStream[] = store.streamLeases
    .filter(lease => !lease.revoked && new Date(lease.expiresAt).getTime() > Date.now())
    .map(lease => ({
      requestId: lease.requestId,
      vendorId: lease.vendorId,
      vendorName: lease.vendorName,
      fields: lease.fields,
      expiresAt: lease.expiresAt,
      streamToken: lease.token,
    }));

  return NextResponse.json({
    citizen: KNOWN_CITIZENS[0],
    knownCitizens: KNOWN_CITIZENS,
    vendors: store.vendors,
    registries: store.registries,
    requests: store.requests,
    logs: store.auditLogs,
    activeStreams,
    availableFields: DATA_FIELD_CATALOG,
    chainVerified: getLedgerVerificationStatus(),
  });
}
