import { NextResponse } from 'next/server';
import { getSession } from '@/lib/session';

/*
 * Explicit access-token renewal. getSession() transparently restores the
 * session from the refresh token (validating the stored hash + expiry) and
 * re-issues the short-lived access cookie when the access token has expired.
 */
export async function POST() {
  const user = await getSession();
  if (!user) return NextResponse.json({ error: 'Session expired · please sign in again' }, { status: 401 });
  return NextResponse.json({ ok: true, user });
}
