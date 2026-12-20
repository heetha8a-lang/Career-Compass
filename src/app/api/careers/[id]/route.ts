import { NextResponse } from 'next/server';
import { ensureStoreReady } from '@/src/lib/server/store.ts';

export async function GET(
  _req: Request,
  context: { params: Promise<{ id: string }> },
) {
  const { id: rawId } = await context.params;
  const id = Number(rawId);
  const store = await ensureStoreReady();
  const career = store.careers.find((c) => c.id === id);
  if (!career) {
    return NextResponse.json({ error: 'Career not found.' }, { status: 404 });
  }
  const relatedCourses = store.courses.filter(
    (course) =>
      course.relatedCareerIds.includes(id) ||
      course.relatedCareerTitles.some(
        (t) => t.toLowerCase() === career.title.toLowerCase(),
      ),
  );
  return NextResponse.json({ career, relatedCourses, dataSource: store.dataSource });
}
