import { NextResponse } from 'next/server';
import { loadFlaskFiles } from '@/src/lib/server/flaskFiles.ts';

export async function GET() {
  return NextResponse.json({ files: loadFlaskFiles() });
}
