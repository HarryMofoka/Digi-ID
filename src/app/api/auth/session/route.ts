import { NextResponse } from 'next/server';
import {
  createSessionToken,
  getActiveSession,
  SESSION_COOKIE_NAME,
  SESSION_TTL_MS,
} from '@/server/auth';

export const dynamic = 'force-dynamic';

/**
 * GET /api/auth/session
 * Verifies the HTTP-only session cookie server-side and optionally extends
 * the sliding inactivity TTL when active user interaction occurs.
 */
export async function GET(req: Request) {
  const session = await getActiveSession(req);
  if (!session) {
    return NextResponse.json({ authenticated: false }, { status: 200 });
  }

  const { searchParams } = new URL(req.url);
  const shouldRefresh = searchParams.get('refresh') === '1';

  const ttlMs = session.role === 'VENDOR' ? 600_000 : SESSION_TTL_MS;
  const responsePayload = {
    authenticated: true,
    role: session.role,
    subjectId: session.subjectId,
    displayName: session.displayName,
    expiresAt: shouldRefresh ? Date.now() + ttlMs : session.expiresAt,
  };

  const response = NextResponse.json(responsePayload);

  if (shouldRefresh) {
    const { token } = createSessionToken(
      session.role,
      session.subjectId,
      session.displayName,
      ttlMs
    );
    response.cookies.set(SESSION_COOKIE_NAME, token, {
      httpOnly: true,
      sameSite: 'lax',
      path: '/',
      maxAge: Math.floor(ttlMs / 1000),
    });
  }

  return response;
}
