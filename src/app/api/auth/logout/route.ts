import { NextResponse } from 'next/server';
import { getActiveSession, SESSION_COOKIE_NAME } from '@/server/auth';
import { extractClientIp } from '@/server/crypto';
import { appendAuditLog } from '@/server/store';

/**
 * POST /api/auth/logout
 * Terminates the active HTTP-only session and logs the termination event.
 */
export async function POST(req: Request) {
  const session = await getActiveSession(req);
  const ip = extractClientIp(req);

  let reason = 'user-logout';
  try {
    const body = (await req.json()) as { reason?: string };
    if (body.reason) reason = body.reason;
  } catch {
    // Optional JSON body
  }

  if (session) {
    appendAuditLog(
      'SESSION_TIMEOUT',
      `Session closed for ${session.role} ${session.subjectId} (${reason}). Ephemeral tokens flushed.`,
      ip
    );
  }

  const response = NextResponse.json({ ok: true, authenticated: false });
  response.cookies.set(SESSION_COOKIE_NAME, '', {
    httpOnly: true,
    sameSite: 'lax',
    path: '/',
    maxAge: 0,
  });
  return response;
}
