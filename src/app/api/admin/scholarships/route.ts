import { NextResponse, type NextRequest } from 'next/server';
import { safeHttpUrl } from '@/server/pgAdapter.ts';
import {
  ensureStoreReady,
  extractSessionFromRequest,
  getNextId,
  sanitizeText,
} from '@/src/lib/server/store.ts';
import type { ScholarshipItem } from '@/shared/types.ts';

export async function POST(req: NextRequest) {
  const authed = extractSessionFromRequest(req);
  if (!authed || authed.session.role !== 'admin') {
    return NextResponse.json({ error: 'Administrator authorization is required.' }, { status: 403 });
  }
  const store = await ensureStoreReady();
  const body = await req.json().catch(() => null);
  const name = sanitizeText(body?.name, 160);
  if (!name) {
    return NextResponse.json({ error: 'Scholarship name is required.' }, { status: 400 });
  }
  const item: ScholarshipItem = {
    id: getNextId(store.scholarships),
    name,
    provider: sanitizeText(body?.provider, 140) || 'Provider',
    eligibility: sanitizeText(body?.eligibility, 400),
    amount: sanitizeText(body?.amount, 100) || 'Varies',
    deadline: sanitizeText(body?.deadline, 80) || 'Check portal',
    applicationUrl: safeHttpUrl(body?.applicationUrl),
    category: sanitizeText(body?.category, 60) || 'Merit Award',
    verificationStatus:
      body?.verificationStatus === 'Official Portal Reference'
        ? 'Official Portal Reference'
        : 'Sample Listing',
  };
  store.scholarships = [item, ...store.scholarships];
  return NextResponse.json({ item }, { status: 201 });
}
