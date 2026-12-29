import { NextResponse } from 'next/server';
import { connectDB, getMode, getCollection } from '@/lib/store';
import { setAuthCookies } from '@/lib/session';
import { verifyPassword } from '@/lib/password';
import { loginSchema } from '@/lib/validation';
import { checkRateLimit, clientIp } from '@/lib/rate-limit';

const SENSITIVE = ['password', 'passwordResetTokenHash', 'passwordResetExpires', 'refreshTokenHash', 'refreshTokenExpires'];
function safeUser(user) {
  const safe = { ...user };
  SENSITIVE.forEach((k) => delete safe[k]);
  return safe;
}

// Demo one-click role login is available ONLY when the app runs on the
// built-in in-memory data (no MONGODB_URI configured at all) — never against
// a real database.
function demoLoginAllowed() {
  return !process.env.MONGODB_URI && getMode() === 'memory';
}

export async function POST(req) {
  await connectDB();
  const body = await req.json().catch(() => ({}));

  // One-click demo role login (no password) — demo mode only.
  if (body.role) {
    if (!demoLoginAllowed()) {
      return NextResponse.json({ error: 'Demo role login is disabled' }, { status: 403 });
    }
    const users = await getCollection('users');
    const list = await users.find({ role: body.role });
    const user = list[0];
    if (!user) return NextResponse.json({ error: 'No demo account for this role' }, { status: 401 });
    await setAuthCookies(user);
    return NextResponse.json({ user: safeUser(user) });
  }

  // Email + password login
  const parsed = loginSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: 'Enter a valid email and password' }, { status: 400 });
  }
  const email = parsed.data.email.toLowerCase();

  const rl = checkRateLimit(`login:${clientIp(req)}:${email}`, { limit: 8, windowMs: 10 * 60 * 1000 });
  if (!rl.allowed) {
    return NextResponse.json({ error: 'Too many sign-in attempts. Please try again in a few minutes.' }, { status: 429 });
  }

  const users = await getCollection('users');
  const found = await users.findOne({ email });
  const ok = found && (await verifyPassword(parsed.data.password, found.password));
  if (!ok) {
    return NextResponse.json({ error: 'Invalid email or password' }, { status: 401 });
  }

  await setAuthCookies(found);
  return NextResponse.json({ user: safeUser(found) });
}
