import { NextResponse, type NextRequest } from 'next/server';
import { ensureStoreReady, extractSessionFromRequest } from '@/src/lib/server/store.ts';

export async function POST(
  req: NextRequest,
  context: { params: Promise<{ careerId: string }> },
) {
  const authed = extractSessionFromRequest(req);
  if (!authed) {
    return NextResponse.json({ error: 'Please sign in to access this resource.' }, { status: 401 });
  }
  const { careerId: rawId } = await context.params;
  const careerId = Number(rawId);
  const store = await ensureStoreReady();

  if (!store.careers.some((c) => c.id === careerId)) {
    return NextResponse.json({ error: 'Career not found.' }, { status: 404 });
  }

  let set = store.savedCareersByUserId.get(authed.session.userId);
  if (!set) {
    set = new Set();
    store.savedCareersByUserId.set(authed.session.userId, set);
  }
  if (set.has(careerId)) {
    set.delete(careerId);
  } else {
    set.add(careerId);
  }

  return NextResponse.json({ savedCareerIds: Array.from(set), saved: set.has(careerId) });
}
