import { NextResponse, type NextRequest } from 'next/server';
import { ensureStoreReady, extractSessionFromRequest } from '@/src/lib/server/store.ts';

export async function POST(
  req: NextRequest,
  context: { params: Promise<{ courseId: string }> },
) {
  const authed = extractSessionFromRequest(req);
  if (!authed) {
    return NextResponse.json({ error: 'Please sign in to access this resource.' }, { status: 401 });
  }
  const { courseId: rawId } = await context.params;
  const courseId = Number(rawId);
  const store = await ensureStoreReady();

  if (!store.courses.some((c) => c.id === courseId)) {
    return NextResponse.json({ error: 'Course not found.' }, { status: 404 });
  }

  const current = store.exploredCoursesByUserId.get(authed.session.userId) ?? [];
  const next = [courseId, ...current.filter((id) => id !== courseId)].slice(0, 8);
  store.exploredCoursesByUserId.set(authed.session.userId, next);

  return NextResponse.json({ exploredCourseIds: next });
}
