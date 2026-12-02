import { NextResponse } from 'next/server';
import { getActiveSession, issueStepUpChallenge } from '@/server/auth';

/**
 * POST /api/auth/webauthn/challenge
 * Generates a single-use cryptographic challenge nonce for WebAuthn / Passkey
 * step-up authentication (or PIN fallback in unsupported environments).
 */
export async function POST(req: Request) {
  const session = await getActiveSession(req);
  if (!session || session.role !== 'CITIZEN') {
    return NextResponse.json(
      { ok: false, error: 'Citizen authentication required for biometric challenge.' },
      { status: 401 }
    );
  }

  const issued = issueStepUpChallenge(session.subjectId);
  return NextResponse.json({
    ok: true,
    challengeId: issued.challengeId,
    challenge: issued.challenge,
    expiresAt: issued.expiresAt,
    rpId: new URL(req.url).hostname,
    userId: session.subjectId,
    userName: session.displayName,
  });
}
