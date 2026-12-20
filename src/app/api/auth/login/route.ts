import { NextResponse, type NextRequest } from 'next/server';
import { verifyPassword } from '@/server/pgAdapter.ts';
import {
  createSession,
  ensureStoreReady,
  isValidEmail,
  sanitizeText,
} from '@/src/lib/server/store.ts';

export async function POST(req: NextRequest) {
  const store = await ensureStoreReady();
  const body = await req.json().catch(() => null);
  const email = sanitizeText(body?.email, 200).toLowerCase();
  const password = typeof body?.password === 'string' ? body.password : '';

  if (!isValidEmail(email) || !password) {
    return NextResponse.json(
      { error: 'Please provide both your email and password.' },
      { status: 400 },
    );
  }

  const user = store.usersByEmail.get(email);
  if (!user || !verifyPassword(password, user.passwordHash)) {
    return NextResponse.json({ error: 'Invalid email or password.' }, { status: 401 });
  }

  const token = createSession({
    id: user.id,
    role: user.role,
    email: user.email,
    fullName: user.fullName,
  });

  return NextResponse.json({
    token,
    user: {
      id: user.id,
      fullName: user.fullName,
      email: user.email,
      role: user.role,
      createdAt: user.createdAt,
    },
  });
}
