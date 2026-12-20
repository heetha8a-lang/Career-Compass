import { NextResponse, type NextRequest } from 'next/server';
import { recommendCareers } from '@/server/tfidf.ts';
import {
  ensureStoreReady,
  extractSessionFromRequest,
  sanitizeList,
  sanitizeText,
} from '@/src/lib/server/store.ts';
import type { AssessmentInput } from '@/shared/types.ts';

export async function POST(req: NextRequest) {
  const store = await ensureStoreReady();
  let body: Partial<AssessmentInput> | undefined;
  try {
    body = (await req.json()) as Partial<AssessmentInput>;
  } catch {
    return NextResponse.json({ error: 'Invalid JSON payload.' }, { status: 400 });
  }

  if (!body || typeof body !== 'object') {
    return NextResponse.json({ error: 'Assessment input payload is required.' }, { status: 400 });
  }

  const parts = [
    sanitizeList(body.technicalInterests, 15).join(' '),
    sanitizeList(body.creativeInterests, 15).join(' '),
    sanitizeText(body.problemSolvingStyle, 200),
    sanitizeList(body.preferredSubjects, 15).join(' '),
    sanitizeText(body.skills, 600),
    sanitizeText(body.qualification, 300),
    sanitizeText(body.preferredField, 200),
    sanitizeText(body.freeTextGoals, 500),
  ]
    .filter(Boolean)
    .join(' ');

  if (parts.trim().length < 3) {
    return NextResponse.json(
      { error: 'Please enter at least a few skills, interests, or subjects to run TF-IDF similarity.' },
      { status: 400 },
    );
  }

  const output = recommendCareers(parts, store.careers, 8);
  const nowIso = new Date().toISOString();
  const stampedResults = output.results.map((r) => ({ ...r, createdAt: nowIso }));

  const authed = extractSessionFromRequest(req);
  if (authed && authed.session.role === 'student') {
    store.recommendationsHistoryByUserId.set(authed.session.userId, stampedResults);
  }

  return NextResponse.json({
    ...output,
    results: stampedResults,
    queryPreview: parts.slice(0, 420),
    savedToAccount: Boolean(authed && authed.session.role === 'student'),
  });
}
