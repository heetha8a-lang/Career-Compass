import { NextResponse } from 'next/server';
import { ensureStoreReady, getPgStatus, isAdminPasscodeConfigured } from '@/src/lib/server/store.ts';

export async function GET() {
  const store = await ensureStoreReady();
  return NextResponse.json({
    dataSource: store.dataSource,
    pg: getPgStatus(),
    portalInfo: store.portalInfo,
    counts: {
      careers: store.careers.length,
      courses: store.courses.length,
      colleges: store.colleges.length,
      scholarships: store.scholarships.length,
      opportunities: store.opportunities.length,
      students: store.usersById.size,
    },
    adminSetup: {
      envConfigured: isAdminPasscodeConfigured(),
      claimed: Boolean(store.claimedAdminHash),
    },
  });
}
