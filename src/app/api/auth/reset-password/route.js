import { NextResponse } from 'next/server';
import { getCollection } from '@/lib/store';
import { hashPassword, hashResetToken, isValidPassword } from '@/lib/password';
import { sendPasswordChangedEmail } from '@/lib/email';
import { checkRateLimit, clientIp } from '@/lib/rate-limit';

/*
 * Password reset — consumes the emailed token (hashed, single-use, 1-hour
 * expiry), sets the new bcrypt password, invalidates the token and every
 * active refresh token (all devices must sign in again).
 */
export async function POST(req) {
  const rl = checkRateLimit(`reset:${clientIp(req)}`, { limit: 10, windowMs: 60 * 60 * 1000 });
  if (!rl.allowed) {
    return NextResponse.json({ error: 'Too many attempts. Please try again later.' }, { status: 429 });
  }

  const body = await req.json().catch(() => ({}));
  const { token } = body;
  const password = typeof body.password === 'string' ? body.password : '';

  if (!token || typeof token !== 'string') {
    return NextResponse.json({ error: 'Reset token is missing' }, { status: 400 });
  }
  if (!isValidPassword(password)) {
    return NextResponse.json({ error: 'Password must be at least 8 characters' }, { status: 400 });
  }

  try {
    const users = await getCollection('users');
    const user = await users.findOne({ passwordResetTokenHash: hashResetToken(token) });
    if (!user || !user.passwordResetExpires || new Date(user.passwordResetExpires).getTime() < Date.now()) {
      return NextResponse.json({ error: 'This reset link is invalid or has expired. Please request a new one.' }, { status: 400 });
    }

    await users.findByIdAndUpdate(user._id, {
      password: await hashPassword(password),
      passwordResetTokenHash: null,
      passwordResetExpires: null,
      refreshTokenHash: null,
      refreshTokenExpires: null,
    });

    await sendPasswordChangedEmail(user.email, { name: user.name });
    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error('[auth] reset-password failed:', err.message);
    return NextResponse.json({ error: 'Could not reset your password. Please try again.' }, { status: 500 });
  }
}
