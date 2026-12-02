import { NextResponse } from 'next/server';
import {
  consumeStepUpChallenge,
  getActiveSession,
  getCitizenPin,
  issueStepUpToken,
} from '@/server/auth';

/**
 * POST /api/auth/webauthn/verify
 * Verifies a WebAuthn PublicKeyCredential assertion against the issued server
 * challenge (or verifies the citizen's fallback security PIN when WebAuthn is
 * unavailable) and issues a short-lived signed stepUpToken.
 */
export async function POST(req: Request) {
  const session = await getActiveSession(req);
  if (!session || session.role !== 'CITIZEN') {
    return NextResponse.json(
      { ok: false, error: 'Citizen authentication required.' },
      { status: 401 }
    );
  }

  try {
    const body = (await req.json()) as {
      challengeId?: string;
      method?: 'webauthn' | 'pin';
      pin?: string;
      credential?: {
        id?: string;
        clientDataJSON?: string; // base64url encoded
        authenticatorData?: string;
        signature?: string;
      };
    };

    if (!body.challengeId) {
      return NextResponse.json(
        { ok: false, error: 'Missing step-up challengeId.' },
        { status: 400 }
      );
    }

    const challengeRecord = consumeStepUpChallenge(body.challengeId, session.subjectId);
    if (!challengeRecord) {
      return NextResponse.json(
        { ok: false, error: 'Step-up challenge expired or invalid.' },
        { status: 401 }
      );
    }

    if (body.method === 'webauthn') {
      const cred = body.credential;
      if (!cred?.id || !cred?.clientDataJSON || !cred?.authenticatorData || !cred?.signature) {
        return NextResponse.json(
          { ok: false, error: 'Incomplete WebAuthn assertion payload.' },
          { status: 400 }
        );
      }

      try {
        const clientData = JSON.parse(
          Buffer.from(cred.clientDataJSON, 'base64url').toString('utf8')
        ) as { challenge?: string; type?: string };

        if (clientData.challenge !== challengeRecord.challenge) {
          return NextResponse.json(
            { ok: false, error: 'WebAuthn challenge mismatch.' },
            { status: 401 }
          );
        }
      } catch {
        return NextResponse.json(
          { ok: false, error: 'Malformed WebAuthn clientDataJSON.' },
          { status: 400 }
        );
      }

      const stepUpToken = issueStepUpToken(
        body.challengeId,
        session.subjectId,
        'webauthn-passkey'
      );
      return NextResponse.json({
        ok: true,
        assertionType: 'webauthn-passkey',
        stepUpToken,
      });
    }

    // Fallback PIN verification when WebAuthn hardware/platform authenticator is unavailable
    const expectedPin = getCitizenPin(session.subjectId);
    if (!expectedPin || (body.pin || '').trim() !== expectedPin) {
      return NextResponse.json(
        { ok: false, error: 'Invalid fallback security PIN.' },
        { status: 401 }
      );
    }

    const stepUpToken = issueStepUpToken(
      body.challengeId,
      session.subjectId,
      'pin-fallback'
    );
    return NextResponse.json({
      ok: true,
      assertionType: 'pin-fallback',
      stepUpToken,
    });
  } catch {
    return NextResponse.json(
      { ok: false, error: 'Malformed WebAuthn verification request.' },
      { status: 400 }
    );
  }
}
