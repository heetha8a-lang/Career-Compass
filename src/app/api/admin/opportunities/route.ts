import { NextResponse, type NextRequest } from 'next/server';
import { safeHttpUrl } from '@/server/pgAdapter.ts';
import {
  ensureStoreReady,
  extractSessionFromRequest,
  getNextId,
  sanitizeList,
  sanitizeText,
} from '@/src/lib/server/store.ts';
import type { OpportunityItem } from '@/shared/types.ts';

export async function POST(req: NextRequest) {
  const authed = extractSessionFromRequest(req);
  if (!authed || authed.session.role !== 'admin') {
    return NextResponse.json({ error: 'Administrator authorization is required.' }, { status: 403 });
  }
  const store = await ensureStoreReady();
  const body = await req.json().catch(() => null);
  const title = sanitizeText(body?.title, 160);
  if (!title) {
    return NextResponse.json({ error: 'Role title is required.' }, { status: 400 });
  }
  const item: OpportunityItem = {
    id: getNextId(store.opportunities),
    title,
    company: sanitizeText(body?.company, 140) || 'Company (Sample)',
    location: sanitizeText(body?.location, 100) || 'Hybrid',
    type: body?.type === 'Job' ? 'Job' : 'Internship',
    requiredSkills: sanitizeList(body?.requiredSkills),
    eligibility: sanitizeText(body?.eligibility, 300),
    stipendOrSalary: sanitizeText(body?.stipendOrSalary, 100) || 'Varies',
    deadline: sanitizeText(body?.deadline, 80) || 'Open',
    applicationUrl: safeHttpUrl(body?.applicationUrl),
    verificationStatus: 'Sample Listing',
  };
  store.opportunities = [item, ...store.opportunities];
  return NextResponse.json({ item }, { status: 201 });
}
