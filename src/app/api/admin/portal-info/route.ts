import { NextResponse, type NextRequest } from 'next/server';
import {
  ensureStoreReady,
  extractSessionFromRequest,
  sanitizeText,
} from '@/src/lib/server/store.ts';

export async function PUT(req: NextRequest) {
  const authed = extractSessionFromRequest(req);
  if (!authed || authed.session.role !== 'admin') {
    return NextResponse.json({ error: 'Administrator authorization is required.' }, { status: 403 });
  }
  const store = await ensureStoreReady();
  const body = await req.json().catch(() => null);
  store.portalInfo = {
    bannerHeading: sanitizeText(body?.bannerHeading, 200) || store.portalInfo.bannerHeading,
    announcement: sanitizeText(body?.announcement, 300) || store.portalInfo.announcement,
  };
  return NextResponse.json({ portalInfo: store.portalInfo });
}
