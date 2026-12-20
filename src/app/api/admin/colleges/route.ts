import { NextResponse, type NextRequest } from 'next/server';
import { safeHttpUrl } from '@/server/pgAdapter.ts';
import {
  ensureStoreReady,
  extractSessionFromRequest,
  getNextId,
  sanitizeList,
  sanitizeText,
} from '@/src/lib/server/store.ts';
import type { CollegeItem } from '@/shared/types.ts';

export async function POST(req: NextRequest) {
  const authed = extractSessionFromRequest(req);
  if (!authed || authed.session.role !== 'admin') {
    return NextResponse.json({ error: 'Administrator authorization is required.' }, { status: 403 });
  }
  const store = await ensureStoreReady();
  const body = await req.json().catch(() => null);
  const name = sanitizeText(body?.name, 160);
  if (!name) {
    return NextResponse.json({ error: 'College name is required.' }, { status: 400 });
  }
  const rawType = sanitizeText(body?.type, 40);
  const type: CollegeItem['type'] =
    rawType === 'Government' ||
    rawType === 'Autonomous' ||
    rawType === 'Deemed University' ||
    rawType === 'Private'
      ? rawType
      : 'Private';
  const item: CollegeItem = {
    id: getNextId(store.colleges),
    name,
    location: sanitizeText(body?.location, 120) || 'India',
    state: sanitizeText(body?.state, 80),
    type,
    availableCourses: sanitizeList(body?.availableCourses),
    annualFeeRange: sanitizeText(body?.annualFeeRange, 80) || 'Check official website',
    entranceExam: sanitizeText(body?.entranceExam, 100) || 'Entrance exam',
    websiteUrl: safeHttpUrl(body?.websiteUrl),
    highlights: sanitizeText(body?.highlights, 400),
    isSample: store.dataSource === 'preview',
  };
  store.colleges = [item, ...store.colleges];
  return NextResponse.json({ item }, { status: 201 });
}
