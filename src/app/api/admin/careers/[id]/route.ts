import { NextResponse, type NextRequest } from 'next/server';
import {
  ensureStoreReady,
  extractSessionFromRequest,
  sanitizeList,
  sanitizeText,
} from '@/src/lib/server/store.ts';
import type { CareerItem } from '@/shared/types.ts';

export async function PUT(
  req: NextRequest,
  context: { params: Promise<{ id: string }> },
) {
  const authed = extractSessionFromRequest(req);
  if (!authed || authed.session.role !== 'admin') {
    return NextResponse.json({ error: 'Administrator authorization is required.' }, { status: 403 });
  }
  const { id: rawId } = await context.params;
  const id = Number(rawId);
  const store = await ensureStoreReady();
  const idx = store.careers.findIndex((c) => c.id === id);
  if (idx === -1) {
    return NextResponse.json({ error: 'Career not found.' }, { status: 404 });
  }
  const body = await req.json().catch(() => null);
  const existing = store.careers[idx];
  const updated: CareerItem = {
    ...existing,
    title: sanitizeText(body?.title, 120) || existing.title,
    category: sanitizeText(body?.category, 80) || existing.category,
    overview: sanitizeText(body?.overview, 800) || existing.overview,
    responsibilities: body?.responsibilities
      ? sanitizeList(body.responsibilities)
      : existing.responsibilities,
    requiredSkills: body?.requiredSkills
      ? sanitizeList(body.requiredSkills)
      : existing.requiredSkills,
    qualifications: sanitizeText(body?.qualifications, 400) || existing.qualifications,
    keywords: sanitizeText(body?.keywords, 500) || existing.keywords,
    opportunities: sanitizeText(body?.opportunities, 400) || existing.opportunities,
    futureScope: sanitizeText(body?.futureScope, 400) || existing.futureScope,
    avgSalaryRange: sanitizeText(body?.avgSalaryRange, 100) || existing.avgSalaryRange,
    demandOutlook: sanitizeText(body?.demandOutlook, 60) || existing.demandOutlook,
  };
  store.careers[idx] = updated;
  return NextResponse.json({ item: updated });
}

export async function DELETE(
  req: NextRequest,
  context: { params: Promise<{ id: string }> },
) {
  const authed = extractSessionFromRequest(req);
  if (!authed || authed.session.role !== 'admin') {
    return NextResponse.json({ error: 'Administrator authorization is required.' }, { status: 403 });
  }
  const { id: rawId } = await context.params;
  const id = Number(rawId);
  const store = await ensureStoreReady();
  store.careers = store.careers.filter((c) => c.id !== id);
  return NextResponse.json({ ok: true });
}
