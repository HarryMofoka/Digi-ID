import { NextResponse } from 'next/server';
import { DATA_FIELD_CATALOG, KNOWN_CITIZENS } from '@/server/catalog';
import { extractClientIp } from '@/server/crypto';
import { evaluatePrivacyPolicy } from '@/server/policyEngine';
import { appendAuditLog, getStore, persistStore } from '@/server/store';
import type { ConsentRequest, ConsentScope, Vendor } from '@/types/identity';

/**
 * POST /api/consent/request
 * Validates target citizen wallet and connected registries, runs server-side
 * privacy overreach evaluation, and creates a pending ConsentRequest.
 */
export async function POST(req: Request) {
  try {
    const body = (await req.json()) as {
      vendor?: Vendor;
      vendorId?: string;
      scope?: ConsentScope;
      citizenId?: string;
    };

    const store = getStore();
    const ip = extractClientIp(req);

    const targetId = (body.citizenId || '').trim();
    const matchedCitizen = KNOWN_CITIZENS.find(
      c => c.id.toUpperCase() === targetId.toUpperCase()
    );
    if (!matchedCitizen) {
      return NextResponse.json(
        {
          ok: false,
          error: `Target citizen wallet "${targetId || 'empty'}" does not exist in the VeriGate directory.`,
        },
        { status: 404 }
      );
    }

    const vendor =
      store.vendors.find(v => v.id === (body.vendorId || body.vendor?.id)) || body.vendor;
    if (!vendor) {
      return NextResponse.json(
        { ok: false, error: 'Invalid or unregistered vendor.' },
        { status: 400 }
      );
    }

    const scope = body.scope;
    if (!scope || !Array.isArray(scope.fields) || scope.fields.length === 0 || !scope.reason?.trim()) {
      return NextResponse.json(
        { ok: false, error: 'Consent scope requires a reason and at least one field.' },
        { status: 400 }
      );
    }

    const disconnectedNames = new Set<string>();
    for (const fieldId of scope.fields) {
      const fieldMeta = DATA_FIELD_CATALOG.find(f => f.id === fieldId);
      if (!fieldMeta) {
        return NextResponse.json(
          { ok: false, error: `Unknown data field "${fieldId}".` },
          { status: 400 }
        );
      }
      const registry = store.registries.find(r => r.id === fieldMeta.registryId);
      if (registry && registry.status === 'DISCONNECTED') {
        disconnectedNames.add(registry.name);
      }
    }

    if (disconnectedNames.size > 0) {
      return NextResponse.json(
        {
          ok: false,
          error: `Request blocked: source registry disconnected by citizen (${Array.from(
            disconnectedNames
          ).join(', ')}).`,
        },
        { status: 403 }
      );
    }

    const { analysis } = await evaluatePrivacyPolicy(vendor, scope);
    const id = `REQ-${Math.floor(100000 + Math.random() * 900000)}`;
    const durationMinutes = Math.min(120, Math.max(1, Number(scope.durationMinutes) || 10));

    const newRequest: ConsentRequest = {
      id,
      citizenId: matchedCitizen.id,
      vendor,
      scope: {
        reason: scope.reason.trim(),
        durationMinutes,
        fields: scope.fields,
      },
      status: 'PENDING',
      requestedAt: new Date().toISOString(),
      expiresAt: new Date(Date.now() + durationMinutes * 60_000).toISOString(),
      aiAnalysis: analysis,
    };

    store.requests.unshift(newRequest);
    persistStore();

    const log = appendAuditLog(
      'REQUEST_RECEIVED',
      `Data share request received for ${matchedCitizen.id} from ${vendor.name} (${vendor.category}) for ${scope.fields.length} data fields. Reason: "${newRequest.scope.reason}"`,
      ip
    );

    return NextResponse.json({ ok: true, request: newRequest, log }, { status: 201 });
  } catch {
    return NextResponse.json(
      { ok: false, error: 'Malformed consent request payload.' },
      { status: 400 }
    );
  }
}
