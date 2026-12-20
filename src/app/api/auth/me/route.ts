import { NextResponse, type NextRequest } from 'next/server';
import { extractSessionFromRequest } from '@/src/lib/server/store.ts';

export async function GET(req: NextRequest) {
  const authed = extractSessionFromRequest(req);
  if (!authed) {
    return NextResponse.json({ error: 'Please sign in to access this resource.' }, { status: 401 });
  }
  const { session } = authed;
  return NextResponse.json({
    user: {
      id: session.userId,
      fullName: session.fullName,
      email: session.email,
      role: session.role,
    },
  });
}
