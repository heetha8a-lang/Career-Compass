import { NextResponse, type NextRequest } from 'next/server';
import { extractSessionFromRequest, getStore } from '@/src/lib/server/store.ts';

export async function POST(req: NextRequest) {
  const authed = extractSessionFromRequest(req);
  if (authed) {
    getStore().sessions.delete(authed.token);
  }
  return NextResponse.json({ ok: true });
}
