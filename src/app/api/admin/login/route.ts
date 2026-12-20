import { NextResponse, type NextRequest } from 'next/server';
import { constantTimeEquals, verifyPassword } from '@/server/pgAdapter.ts';
import { createSession, ensureStoreReady, sanitizeText } from '@/src/lib/server/store.ts';

export async function POST(req: NextRequest) {
  const store = await ensureStoreReady();
  const body = await req.json().catch(() => null);
  const email = sanitizeText(body?.email, 200).toLowerCase() || 'admin@portal.local';
  const password = typeof body?.password === 'string' ? body.password : '';

  if (!password) {
    return NextResponse.json(
      { error: 'Please enter the administrator password or passcode.' },
      { status: 400 },
    );
  }

  const envPasscode = process.env.ADMIN_PASSCODE?.trim();
  let authorized = false;

  if (envPasscode) {
    authorized = constantTimeEquals(password, envPasscode);
  } else if (store.claimedAdminHash) {
    authorized = verifyPassword(password, store.claimedAdminHash);
  } else {
    return NextResponse.json(
      { error: 'No admin passcode is configured yet. Complete first-run admin setup first.' },
      { status: 400 },
    );
  }

  if (!authorized) {
    return NextResponse.json({ error: 'Invalid administrator credentials.' }, { status: 401 });
  }

  const adminEmail = envPasscode ? email : store.claimedAdminEmail || email;
  const token = createSession({
    id: 0,
    role: 'admin',
    email: adminEmail,
    fullName: 'Portal Administrator',
  });
  return NextResponse.json({
    token,
    user: { id: 0, role: 'admin', email: adminEmail, fullName: 'Portal Administrator' },
  });
}
