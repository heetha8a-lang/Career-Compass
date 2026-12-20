import { NextResponse, type NextRequest } from 'next/server';
import {
  ensureStoreReady,
  extractSessionFromRequest,
  sanitizeText,
} from '@/src/lib/server/store.ts';
import type { StudentProfile } from '@/shared/types.ts';

export async function PUT(req: NextRequest) {
  const authed = extractSessionFromRequest(req);
  if (!authed) {
    return NextResponse.json({ error: 'Please sign in to access this resource.' }, { status: 401 });
  }
  const store = await ensureStoreReady();
  const { session } = authed;
  const body = await req.json().catch(() => null);
  const existing = store.profilesByUserId.get(session.userId);
  const fullName = sanitizeText(body?.fullName, 120) || session.fullName;

  const updated: StudentProfile = {
    studentId: session.userId,
    fullName,
    email: session.email,
    educationLevel:
      sanitizeText(body?.educationLevel, 80) || existing?.educationLevel || 'Undergraduate',
    qualification: sanitizeText(body?.qualification, 200),
    academicStream: sanitizeText(body?.academicStream, 120),
    skills: sanitizeText(body?.skills, 500),
    interests: sanitizeText(body?.interests, 500),
    preferredField: sanitizeText(body?.preferredField, 160),
    preferredLocation: sanitizeText(body?.preferredLocation, 160),
    updatedAt: new Date().toISOString(),
  };

  store.profilesByUserId.set(session.userId, updated);
  const user = store.usersById.get(session.userId);
  if (user) {
    user.fullName = fullName;
  }
  session.fullName = fullName;

  return NextResponse.json({ profile: updated });
}
