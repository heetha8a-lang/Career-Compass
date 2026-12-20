import { NextResponse, type NextRequest } from 'next/server';
import { ensureStoreReady, extractSessionFromRequest } from '@/src/lib/server/store.ts';
import type { CourseItem } from '@/shared/types.ts';

export async function GET(req: NextRequest) {
  const authed = extractSessionFromRequest(req);
  if (!authed) {
    return NextResponse.json({ error: 'Please sign in to access this resource.' }, { status: 401 });
  }
  const store = await ensureStoreReady();
  const { session } = authed;

  const profile = store.profilesByUserId.get(session.userId) ?? {
    studentId: session.userId,
    fullName: session.fullName,
    email: session.email,
    educationLevel: 'Undergraduate',
    qualification: '',
    academicStream: '',
    skills: '',
    interests: '',
    preferredField: '',
    preferredLocation: '',
    updatedAt: new Date().toISOString(),
  };

  const savedIds = Array.from(store.savedCareersByUserId.get(session.userId) ?? []);
  const savedCareers = store.careers.filter((c) => savedIds.includes(c.id));

  const exploredIds = store.exploredCoursesByUserId.get(session.userId) ?? [];
  const exploredCourses = exploredIds
    .map((id) => store.courses.find((c) => c.id === id))
    .filter((c): c is CourseItem => Boolean(c));

  const recommendations = store.recommendationsHistoryByUserId.get(session.userId) ?? [];

  return NextResponse.json({
    profile,
    savedCareers,
    exploredCourses,
    recommendations,
    scholarships: store.scholarships.slice(0, 3),
    opportunities: store.opportunities.slice(0, 4),
  });
}
