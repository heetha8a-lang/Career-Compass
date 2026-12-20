import { NextResponse, type NextRequest } from 'next/server';
import { hashPassword } from '@/server/pgAdapter.ts';
import {
  createSession,
  ensureStoreReady,
  isAdminPasscodeConfigured,
  isValidEmail,
  sanitizeText,
} from '@/src/lib/server/store.ts';

export async function POST(req: NextRequest) {
  const store = await ensureStoreReady();
  if (isAdminPasscodeConfigured()) {
    return NextResponse.json(
      { error: 'Admin passcode is already managed by server environment configuration.' },
      { status: 403 },
    );
  }
  if (store.claimedAdminHash) {
    return NextResponse.json(
      { error: 'Administrator account has already been claimed. Please sign in.' },
      { status: 409 },
    );
  }

  const body = await req.json().catch(() => null);
  const email = sanitizeText(body?.email, 200).toLowerCase() || 'admin@portal.local';
  const password = typeof body?.password === 'string' ? body.password : '';

  if (!isValidEmail(email)) {
    return NextResponse.json({ error: 'Please enter a valid admin email address.' }, { status: 400 });
  }
  if (password.length < 8) {
    return NextResponse.json(
      { error: 'Admin password must be at least 8 characters long.' },
      { status: 400 },
    );
  }

  store.claimedAdminHash = hashPassword(password);
  store.claimedAdminEmail = email;
  const token = createSession({ id: 0, role: 'admin', email, fullName: 'Portal Administrator' });
  return NextResponse.json(
    { token, user: { id: 0, role: 'admin', email, fullName: 'Portal Administrator' } },
    { status: 201 },
  );
}
