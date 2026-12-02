import { NextResponse } from 'next/server';
import { getStore } from '@/server/store';

export const dynamic = 'force-dynamic';

/**
 * GET /api/vendors
 * Returns public registered vendor metadata (trustScore, verified flag, category)
 * for the Vendor Portal sign-in selector without exposing credentials.
 */
export async function GET() {
  const store = getStore();
  return NextResponse.json({
    ok: true,
    vendors: store.vendors,
  });
}
