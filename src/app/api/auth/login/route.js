import { NextResponse } from 'next/server';
import { connectDB, getMode, getCollection } from '@/lib/store';
import { setAuthCookies } from '@/lib/session';
import { verifyPassword } from '@/lib/password';
import { loginSchema } from '@/lib/validation';
import { checkRateLimit, clientIp } from '@/lib/rate-limit';
import { ROLE_LIST } from '@/constants/roles';
import { buildSeed } from '@/constants/seed-data';

const SENSITIVE = ['password', 'passwordResetTokenHash', 'passwordResetExpires', 'refreshTokenHash', 'refreshTokenExpires'];
function safeUser(user) {
  if (!user) return user;
  // Mongoose documents must go through toObject() first · a shallow spread
  // copies mongoose internals ($__, _doc) instead of the schema fields (and
  // would leak the password hash). Memory-mode users are plain objects.
  const plain = typeof user.toObject === 'function' ? user.toObject() : { ...user };
  SENSITIVE.forEach((k) => delete plain[k]);
  return plain;
}

/*
 * Public demo · one-click, passwordless role login ("Explore the live demo").
 * Available in BOTH data modes:
 *  - memory mode (no MONGODB_URI): the built-in in-memory demo dataset;
 *  - mongo mode: the dedicated demo accounts from the shared seed dataset
 *    (inserted by `npm run seed`, or auto-provisioned on first click).
 *
 * Safety rules (what keeps your REAL accounts out of it):
 *  1. A demo login NEVER resolves to an arbitrary real account. In mongo
 *     mode it only matches the seeded demo records (stable ids u1…u10) or
 *     records explicitly flagged `isDemo: true` · never "the first user
 *     with that role", which would be a real employee/owner.
 *  2. Rate-limited per IP, like the password login.
 *  3. The whole feature can be switched off with ALLOW_DEMO_LOGIN=false
 *     (the sign-in page hides the button with the same variable).
 */
export function demoLoginAllowed() {
  return process.env.ALLOW_DEMO_LOGIN !== 'false';
}

const VALID_DEMO_ROLES = new Set(ROLE_LIST.map((r) => r.id));

// The demo user definitions (id, name, email, avatar, role…) come from the
// shared seed dataset · the exact documents `npm run seed` inserts into
// MongoDB, so both paths always serve the same demo accounts.
let _demoUsersByRole = null;
function demoUserForRole(role) {
  if (!_demoUsersByRole) {
    _demoUsersByRole = {};
    for (const u of buildSeed().users) {
      if (!_demoUsersByRole[u.role]) _demoUsersByRole[u.role] = u;
    }
  }
  return _demoUsersByRole[role] || null;
}

async function resolveDemoUser(role) {
  const users = await getCollection('users');

  // Memory mode only ever holds the demo dataset · first user of the role.
  if (getMode() === 'memory') {
    const list = await users.find({ role });
    return list[0] || null;
  }

  // MongoDB · only dedicated demo records, tried in order:
  //   1. the seeded demo user (stable _id u1…u10 from the seed dataset);
  //   2. any account explicitly flagged `isDemo: true`;
  //   3. auto-provision the demo user for this role on first use · the same
  //      document `npm run seed` would insert. Real users are never touched.
  const seedUser = demoUserForRole(role);
  if (seedUser) {
    const seeded = await users.findOne({ _id: seedUser._id, role });
    if (seeded) return seeded;
  }
  const flagged = await users.findOne({ role, isDemo: true });
  if (flagged) return flagged;
  if (!seedUser) return null;
  try {
    return await users.create({ ...seedUser, isDemo: true });
  } catch {
    // e.g. a concurrent click provisioned it first · fall back to a read.
    return users.findOne({ _id: seedUser._id, role });
  }
}

export async function POST(req) {
  await connectDB();
  const body = await req.json().catch(() => ({}));

  // One-click demo role login (no password) · public demo, see rules above.
  if (body.role) {
    if (!demoLoginAllowed()) {
      return NextResponse.json({ error: 'Demo role login is disabled' }, { status: 403 });
    }
    if (!VALID_DEMO_ROLES.has(body.role)) {
      return NextResponse.json({ error: 'Unknown demo role' }, { status: 400 });
    }
    const rl = checkRateLimit(`demo-login:${clientIp(req)}`, { limit: 10, windowMs: 10 * 60 * 1000 });
    if (!rl.allowed) {
      return NextResponse.json({ error: 'Too many demo sign-ins. Please try again in a few minutes.' }, { status: 429 });
    }
    const user = await resolveDemoUser(body.role);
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
