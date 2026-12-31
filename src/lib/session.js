/*
 * Authentication core · JWT access tokens + opaque refresh tokens.
 *
 * - Access token: short-lived (1h) HS256 JWT via `jose`, httpOnly cookie
 *   `is_session`. Claims carry identity for logging only; the user record is
 *   always re-fetched from the database, so role/permission changes apply
 *   immediately.
 * - Refresh token: opaque 384-bit random value, stored ONLY as a SHA-256 hash
 *   on the user record (30 days), httpOnly cookie `is_refresh`. When the
 *   access token expires, the session is transparently restored from the
 *   refresh token and the access cookie is renewed (renewal succeeds in route
 *   handlers/server actions; in server components the read-only cookie store
 *   is silently skipped · the next API call renews it).
 * - Refresh tokens are invalidated on logout, password change and password
 *   reset. Sessions from before this migration hold a non-JWT cookie and
 *   simply expire · users sign in once again.
 */
import { cookies } from 'next/headers';
import { SignJWT, jwtVerify } from 'jose';
import crypto from 'crypto';
import { getCollection } from './store';

export const SESSION_COOKIE = 'is_session';
export const REFRESH_COOKIE = 'is_refresh';

const ACCESS_TTL_SEC = 60 * 60; // 1 hour
const REFRESH_TTL_SEC = 60 * 60 * 24 * 30; // 30 days

if (!process.env.JWT_SECRET) {
  console.warn('[auth] JWT_SECRET is not set · using an ephemeral key for this instance. Set JWT_SECRET in production.');
}
const secretKey = process.env.JWT_SECRET
  ? new TextEncoder().encode(process.env.JWT_SECRET)
  : crypto.randomBytes(32);

const cookieBase = {
  httpOnly: true,
  sameSite: 'lax',
  path: '/',
  secure: process.env.NODE_ENV === 'production',
};

const SENSITIVE_FIELDS = [
  'password',
  'passwordResetTokenHash',
  'passwordResetExpires',
  'refreshTokenHash',
  'refreshTokenExpires',
];

function safeUser(user) {
  if (!user) return user;
  // Mongoose documents must go through toObject() first · a shallow spread
  // copies mongoose internals ($__, _doc) instead of the schema fields, which
  // broke every consumer (role/permission checks, /api/auth/me) in mongo
  // mode and leaked the credential hashes inside `_doc`. Memory-mode users
  // are already plain objects.
  const plain = typeof user.toObject === 'function' ? user.toObject() : { ...user };
  SENSITIVE_FIELDS.forEach((k) => delete plain[k]);
  return plain;
}

async function signAccessToken(user) {
  return new SignJWT({ role: user.role, name: user.name, email: user.email })
    .setProtectedHeader({ alg: 'HS256' })
    .setSubject(String(user._id))
    .setIssuedAt()
    .setExpirationTime(`${ACCESS_TTL_SEC}s`)
    .sign(secretKey);
}

async function verifyAccessToken(token) {
  try {
    const { payload } = await jwtVerify(token, secretKey);
    return payload;
  } catch {
    return null;
  }
}

export function generateRefreshToken() {
  return crypto.randomBytes(48).toString('hex');
}

export function hashToken(token) {
  return crypto.createHash('sha256').update(String(token)).digest('hex');
}

// Issues both cookies and stores the refresh-token hash on the user record.
export async function setAuthCookies(user) {
  const store = await cookies();
  const refreshToken = generateRefreshToken();
  store.set(SESSION_COOKIE, await signAccessToken(user), { ...cookieBase, maxAge: ACCESS_TTL_SEC });
  store.set(REFRESH_COOKIE, refreshToken, { ...cookieBase, maxAge: REFRESH_TTL_SEC });
  await getCollection('users').then((users) =>
    users.findByIdAndUpdate(user._id, {
      refreshTokenHash: hashToken(refreshToken),
      refreshTokenExpires: new Date(Date.now() + REFRESH_TTL_SEC * 1000).toISOString(),
    })
  );
}

export async function clearAuthCookies() {
  const store = await cookies();
  const refreshToken = store.get(REFRESH_COOKIE)?.value;
  store.set(SESSION_COOKIE, '', { ...cookieBase, maxAge: 0 });
  store.set(REFRESH_COOKIE, '', { ...cookieBase, maxAge: 0 });
  if (refreshToken) {
    try {
      const users = await getCollection('users');
      const user = await users.findOne({ refreshTokenHash: hashToken(refreshToken) });
      if (user) await users.findByIdAndUpdate(user._id, { refreshTokenHash: null, refreshTokenExpires: null });
    } catch { /* best effort */ }
  }
}

/*
 * Resolves the signed-in user from the access token, falling back to the
 * refresh token. Read-only safe anywhere; cookie renewal is best-effort.
 */
export async function getSession() {
  const store = await cookies();
  const accessToken = store.get(SESSION_COOKIE)?.value;
  const payload = accessToken ? await verifyAccessToken(accessToken) : null;
  let userId = payload?.sub || null;

  if (!userId) {
    const refreshToken = store.get(REFRESH_COOKIE)?.value;
    if (refreshToken) {
      const users = await getCollection('users');
      const user = await users.findOne({ refreshTokenHash: hashToken(refreshToken) });
      if (user && user.refreshTokenExpires && new Date(user.refreshTokenExpires).getTime() > Date.now()) {
        userId = user._id;
        try {
          store.set(SESSION_COOKIE, await signAccessToken(user), { ...cookieBase, maxAge: ACCESS_TTL_SEC });
        } catch { /* cookie store is read-only inside server components */ }
      }
    }
  }

  if (!userId) return null;
  const users = await getCollection('users');
  const user = await users.findById(userId);
  if (!user) return null;
  return safeUser(user);
}
