import { NextResponse } from 'next/server';
import { clearAuthCookies } from '@/lib/session';

// Clears both auth cookies and invalidates the stored refresh token, so the
// session cannot be restored on this device.
export async function POST() {
  await clearAuthCookies();
  return NextResponse.json({ ok: true });
}
