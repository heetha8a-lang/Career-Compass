import { NextResponse, type NextRequest } from 'next/server';
import { hashPassword } from '@/server/pgAdapter.ts';
import {
  createSession,
  ensureStoreReady,
  isValidEmail,
  sanitizeText,
  type StoredUser,
} from '@/src/lib/server/store.ts';

export async function POST(req: NextRequest) {
  const store = await ensureStoreReady();
  const body = await req.json().catch(() => null);
  const fullName = sanitizeText(body?.fullName, 120);
  const email = sanitizeText(body?.email, 200).toLowerCase();
  const password = typeof body?.password === 'string' ? body.password : '';
  const educationLevel = sanitizeText(body?.educationLevel, 80) || 'Undergraduate';
  const academicStream = sanitizeText(body?.academicStream, 120);

  if (fullName.length < 2) {
    return NextResponse.json(
      { error: 'Please enter your full name (at least 2 characters).' },
      { status: 400 },
    );
  }
  if (!isValidEmail(email)) {
    return NextResponse.json({ error: 'Please enter a valid email address.' }, { status: 400 });
  }
  if (password.length < 8) {
    return NextResponse.json(
      { error: 'Password must be at least 8 characters long.' },
      { status: 400 },
    );
  }
  if (store.usersByEmail.has(email)) {
    return NextResponse.json(
      { error: 'An account with this email already exists.' },
      { status: 409 },
    );
  }

  const id = store.nextUserId++;
  const createdAt = new Date().toISOString();
  const user: StoredUser = {
    id,
    fullName,
    email,
    passwordHash: hashPassword(password),
    role: 'student',
    createdAt,
  };
  store.usersByEmail.set(email, user);
  store.usersById.set(id, user);
  store.profilesByUserId.set(id, {
    studentId: id,
    fullName,
    email,
    educationLevel,
    qualification: '',
    academicStream,
    skills: '',
    interests: '',
    preferredField: '',
    preferredLocation: '',
    updatedAt: createdAt,
  });
  store.savedCareersByUserId.set(id, new Set());
  store.exploredCoursesByUserId.set(id, []);

  const token = createSession({ id, role: 'student', email, fullName });
  return NextResponse.json(
    { token, user: { id, fullName, email, role: 'student', createdAt } },
    { status: 201 },
  );
}
