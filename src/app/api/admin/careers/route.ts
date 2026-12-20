import { NextResponse, type NextRequest } from 'next/server';
import {
  ensureStoreReady,
  extractSessionFromRequest,
  getNextId,
  sanitizeList,
  sanitizeText,
} from '@/src/lib/server/store.ts';
import type { CareerItem } from '@/shared/types.ts';

export async function POST(req: NextRequest) {
  const authed = extractSessionFromRequest(req);
  if (!authed || authed.session.role !== 'admin') {
    return NextResponse.json({ error: 'Administrator authorization is required.' }, { status: 403 });
  }
  const store = await ensureStoreReady();
  const body = await req.json().catch(() => null);
  const title = sanitizeText(body?.title, 120);
  if (!title) {
    return NextResponse.json({ error: 'Career title is required.' }, { status: 400 });
  }

  const item: CareerItem = {
    id: getNextId(store.careers),
    title,
    category: sanitizeText(body?.category, 80) || 'Engineering & Tech',
    overview: sanitizeText(body?.overview, 800),
    responsibilities: sanitizeList(body?.responsibilities),
    requiredSkills: sanitizeList(body?.requiredSkills),
    qualifications: sanitizeText(body?.qualifications, 400),
    keywords: sanitizeText(body?.keywords, 500) || title.toLowerCase(),
    opportunities: sanitizeText(body?.opportunities, 400),
    futureScope: sanitizeText(body?.futureScope, 400),
    avgSalaryRange: sanitizeText(body?.avgSalaryRange, 100) || 'Varies',
    demandOutlook: sanitizeText(body?.demandOutlook, 60) || 'Growing',
    isSample: store.dataSource === 'preview',
  };
  store.careers = [item, ...store.careers];
  return NextResponse.json({ item }, { status: 201 });
}
