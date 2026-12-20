import { NextResponse, type NextRequest } from 'next/server';
import {
  ensureStoreReady,
  extractSessionFromRequest,
  getPgStatus,
} from '@/src/lib/server/store.ts';

export async function GET(req: NextRequest) {
  const authed = extractSessionFromRequest(req);
  if (!authed || authed.session.role !== 'admin') {
    return NextResponse.json({ error: 'Administrator authorization is required.' }, { status: 403 });
  }
  const store = await ensureStoreReady();

  const studentsList = Array.from(store.usersById.values()).map((u) => {
    const prof = store.profilesByUserId.get(u.id);
    return {
      id: u.id,
      fullName: u.fullName,
      email: u.email,
      educationLevel: prof?.educationLevel ?? '',
      academicStream: prof?.academicStream ?? '',
      preferredField: prof?.preferredField ?? '',
      createdAt: u.createdAt,
    };
  });

  return NextResponse.json({
    dataSource: store.dataSource,
    pg: getPgStatus(),
    portalInfo: store.portalInfo,
    students: studentsList,
    careers: store.careers,
    courses: store.courses,
    colleges: store.colleges,
    scholarships: store.scholarships,
    opportunities: store.opportunities,
  });
}
