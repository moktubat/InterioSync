import { NextResponse } from 'next/server';
import { getSession, setAuthCookies } from '@/lib/session';
import { getCollection } from '@/lib/store';
import { hashPassword, verifyPassword } from '@/lib/password';
import { changePasswordSchema } from '@/lib/validation';
import { checkRateLimit } from '@/lib/rate-limit';
import { sendPasswordChangedEmail } from '@/lib/email';

/*
 * Password change for a signed-in user: verifies the current password,
 * stores the new bcrypt hash and invalidates every other refresh token
 * (other devices must sign in again with the new password).
 */
export async function POST(req) {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: 'Not signed in' }, { status: 401 });

  const rl = checkRateLimit(`pwchange:${session._id}`, { limit: 5, windowMs: 15 * 60 * 1000 });
  if (!rl.allowed) {
    return NextResponse.json({ error: 'Too many attempts. Please try again later.' }, { status: 429 });
  }

  const parsed = changePasswordSchema.safeParse(await req.json().catch(() => ({})));
  if (!parsed.success) {
    const issue = parsed.error.issues[0];
    return NextResponse.json({ error: issue.message }, { status: 400 });
  }
  const { currentPassword, newPassword } = parsed.data;

  try {
    const users = await getCollection('users');
    const user = await users.findById(session._id);
    if (!user) return NextResponse.json({ error: 'Account not found' }, { status: 404 });

    if (!(await verifyPassword(currentPassword, user.password))) {
      return NextResponse.json({ error: 'Current password is incorrect' }, { status: 400 });
    }

    await users.findByIdAndUpdate(user._id, {
      password: await hashPassword(newPassword),
      // Invalidate reset tokens and all other sessions
      passwordResetTokenHash: null,
      passwordResetExpires: null,
      refreshTokenHash: null,
      refreshTokenExpires: null,
    });
    // Fresh cookies for the current session (other devices stay signed out)
    await setAuthCookies(user);
    await sendPasswordChangedEmail(user.email, { name: user.name });
    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error('[auth] change-password failed:', err.message);
    return NextResponse.json({ error: 'Could not change your password. Please try again.' }, { status: 500 });
  }
}
