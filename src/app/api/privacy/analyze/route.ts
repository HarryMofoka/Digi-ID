import { NextResponse } from 'next/server';
import { evaluatePrivacyPolicy } from '@/server/policyEngine';
import type { ConsentScope, Vendor } from '@/types/identity';

/**
 * POST /api/privacy/analyze
 * Server-side AI / policy evaluation endpoint for POPIA/GDPR overreach scoring
 * across all VendorCategory types.
 */
export async function POST(req: Request) {
  try {
    const body = (await req.json()) as {
      vendor?: Vendor;
      scope?: ConsentScope;
    };

    if (!body.vendor || !body.scope || !Array.isArray(body.scope.fields)) {
      return NextResponse.json(
        { ok: false, error: 'Vendor and scope with fields array are required.' },
        { status: 400 }
      );
    }

    const { analysis, engine } = await evaluatePrivacyPolicy(body.vendor, body.scope);
    return NextResponse.json({ ok: true, engine, analysis });
  } catch {
    return NextResponse.json(
      { ok: false, error: 'Unable to evaluate privacy policy for request.' },
      { status: 400 }
    );
  }
}
