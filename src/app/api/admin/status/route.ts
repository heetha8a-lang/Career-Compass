import { NextResponse } from 'next/server';
import { ensureStoreReady, isAdminPasscodeConfigured } from '@/src/lib/server/store.ts';

export async function GET() {
  const store = await ensureStoreReady();
  return NextResponse.json({
    envConfigured: isAdminPasscodeConfigured(),
    claimed: Boolean(store.claimedAdminHash),
  });
}
