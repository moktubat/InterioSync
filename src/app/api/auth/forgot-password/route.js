import { NextResponse } from 'next/server';
import { getCollection } from '@/lib/store';
import { generateResetToken, hashResetToken, RESET_TOKEN_TTL_MS } from '@/lib/password';
import { sendPasswordResetEmail } from '@/lib/email';
import { forgotPasswordSchema } from '@/lib/validation';
import { checkRateLimit, clientIp } from '@/lib/rate-limit';

/*
 * Forgot password · always responds the same way (no account enumeration).
 * Stores a hashed, single-use, 1-hour reset token on the user record and
 * emails a reset link. Rate limited per email+IP (3 / hour).
 */
export async function POST(req) {
  const parsed = forgotPasswordSchema.safeParse(await req.json().catch(() => ({})));
  if (!parsed.success) {
    return NextResponse.json({ error: 'A valid email is required' }, { status: 400 });
  }
  const email = parsed.data.email.toLowerCase();

  const rl = checkRateLimit(`forgot:${clientIp(req)}:${email}`, { limit: 3, windowMs: 60 * 60 * 1000 });
  if (!rl.allowed) {
    return NextResponse.json({ error: 'Too many reset requests. Please try again later.' }, { status: 429 });
  }

  const appUrl = process.env.APP_URL || new URL(req.url).origin;
  try {
    const users = await getCollection('users');
    const user = await users.findOne({ email });
    if (user) {
      const token = generateResetToken();
      await users.findByIdAndUpdate(user._id, {
        passwordResetTokenHash: hashResetToken(token),
        passwordResetExpires: new Date(Date.now() + RESET_TOKEN_TTL_MS).toISOString(),
      });
      const resetUrl = `${appUrl}/reset-password?token=${token}`;
      await sendPasswordResetEmail(user.email, { name: user.name, resetUrl });
      // Local convenience only: with INTERIOSYNC_DEBUG=true and no mail
      // provider configured, log the link so the flow is testable in
      // development. Never logged by default · it is a live credential.
      if (!process.env.RESEND_API_KEY && process.env.INTERIOSYNC_DEBUG === 'true' && process.env.NODE_ENV !== 'production') {
        console.info(`[auth] debug password-reset link: ${resetUrl}`);
      }
    }
  } catch (err) {
    console.error('[auth] forgot-password failed:', err.message);
  }

  // Identical response whether or not the account exists
  return NextResponse.json({ ok: true });
}
