import { NextResponse } from 'next/server';
import { ensureStoreReady } from '@/src/lib/server/store.ts';

export async function GET() {
  const store = await ensureStoreReady();
  return NextResponse.json({ items: store.opportunities, dataSource: store.dataSource });
}
