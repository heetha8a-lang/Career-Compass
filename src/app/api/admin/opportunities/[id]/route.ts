import { NextResponse, type NextRequest } from 'next/server';
import { ensureStoreReady, extractSessionFromRequest } from '@/src/lib/server/store.ts';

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
  store.opportunities = store.opportunities.filter((o) => o.id !== id);
  return NextResponse.json({ ok: true });
}
