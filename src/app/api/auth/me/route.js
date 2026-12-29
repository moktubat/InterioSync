import { NextResponse } from 'next/server';
import { getSession } from '@/lib/session';
import { connectDB, getMode } from '@/lib/store';

export async function GET() {
  const mode = await connectDB();
  const user = await getSession();
  return NextResponse.json({ user, mode: getMode() });
}
