import { NextResponse, type NextRequest } from 'next/server';
import {
  ensureStoreReady,
  extractSessionFromRequest,
  getNextId,
  sanitizeList,
  sanitizeText,
} from '@/src/lib/server/store.ts';
import type { CourseItem } from '@/shared/types.ts';

export async function POST(req: NextRequest) {
  const authed = extractSessionFromRequest(req);
  if (!authed || authed.session.role !== 'admin') {
    return NextResponse.json({ error: 'Administrator authorization is required.' }, { status: 403 });
  }
  const store = await ensureStoreReady();
  const body = await req.json().catch(() => null);
  const title = sanitizeText(body?.title, 160);
  if (!title) {
    return NextResponse.json({ error: 'Course title is required.' }, { status: 400 });
  }
  const item: CourseItem = {
    id: getNextId(store.courses),
    title,
    provider: sanitizeText(body?.provider, 140) || 'Higher Education Program',
    category: sanitizeText(body?.category, 80) || 'Certification Course',
    duration: sanitizeText(body?.duration, 60) || '8 Weeks',
    level: sanitizeText(body?.level, 60) || 'Undergraduate',
    eligibility: sanitizeText(body?.eligibility, 300),
    description: sanitizeText(body?.description, 700),
    relatedCareerIds: [],
    relatedCareerTitles: sanitizeList(body?.relatedCareerTitles),
    isSample: store.dataSource === 'preview',
  };
  store.courses = [item, ...store.courses];
  return NextResponse.json({ item }, { status: 201 });
}
