import { NextResponse } from 'next/server';
import {
  createSessionToken,
  findCitizenById,
  findVendorById,
  getCitizenPin,
  SESSION_COOKIE_NAME,
  SESSION_TTL_MS,
  VENDOR_API_CREDENTIALS,
} from '@/server/auth';
import { extractClientIp } from '@/server/crypto';
import { appendAuditLog } from '@/server/store';

/**
 * POST /api/auth/login
 * Authenticates either a Citizen (wallet ID + security PIN / passkey) or
 * a Relying-Party Vendor (vendor ID + API key) and sets an HTTP-only session cookie.
 */
export async function POST(req: Request) {
  try {
    const body = (await req.json()) as {
      role?: 'CITIZEN' | 'VENDOR';
      citizenId?: string;
      pin?: string;
      vendorId?: string;
      apiKey?: string;
    };

    const ip = extractClientIp(req);
    const role = body.role || 'CITIZEN';

    if (role === 'CITIZEN') {
      const citizen = findCitizenById(body.citizenId || '');
      if (!citizen) {
        return NextResponse.json(
          { ok: false, error: 'Citizen wallet ID was not found.' },
          { status: 401 }
        );
      }

      const expectedPin = getCitizenPin(citizen.id);
      if (!expectedPin || (body.pin || '').trim() !== expectedPin) {
        return NextResponse.json(
          { ok: false, error: 'Invalid security PIN. Please check your credentials.' },
          { status: 401 }
        );
      }

      const { token, session } = createSessionToken('CITIZEN', citizen.id, citizen.fullName);
      appendAuditLog(
        'AUTHENTICATED',
        `Citizen ${citizen.id} (${citizen.fullName}) signed in with verified credentials.`,
        ip
      );

      const response = NextResponse.json({
        ok: true,
        authenticated: true,
        role: session.role,
        subjectId: session.subjectId,
        displayName: session.displayName,
        expiresAt: session.expiresAt,
      });

      response.cookies.set(SESSION_COOKIE_NAME, token, {
        httpOnly: true,
        sameSite: 'lax',
        path: '/',
        maxAge: Math.floor(SESSION_TTL_MS / 1000),
      });

      return response;
    }

    if (role === 'VENDOR') {
      const vendor = findVendorById((body.vendorId || '').trim());
      const creds = vendor ? VENDOR_API_CREDENTIALS[vendor.id] : undefined;
      if (!vendor || !creds || (body.apiKey || '').trim() !== creds.apiKey) {
        return NextResponse.json(
          { ok: false, error: 'Invalid organization ID or vendor API key.' },
          { status: 401 }
        );
      }

      const { token, session } = createSessionToken('VENDOR', vendor.id, vendor.name, 600_000);
      appendAuditLog(
        'AUTHENTICATED',
        `Organization ${vendor.name} (${vendor.id}) authenticated via Vendor API credentials.`,
        ip
      );

      const response = NextResponse.json({
        ok: true,
        authenticated: true,
        role: session.role,
        subjectId: session.subjectId,
        displayName: session.displayName,
        expiresAt: session.expiresAt,
      });

      response.cookies.set(SESSION_COOKIE_NAME, token, {
        httpOnly: true,
        sameSite: 'lax',
        path: '/',
        maxAge: 600,
      });

      return response;
    }

    return NextResponse.json({ ok: false, error: 'Unsupported role.' }, { status: 400 });
  } catch {
    return NextResponse.json({ ok: false, error: 'Malformed login request.' }, { status: 400 });
  }
}
