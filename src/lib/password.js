/*
 * Password and reset-token helpers, shared by the auth routes.
 * Passwords are bcrypt-hashed (same scheme as the seed data / login route).
 * Reset tokens are 256-bit random values stored ONLY as a SHA-256 hash, so a
 * database leak cannot be used to reset anyone's password.
 */
import bcrypt from 'bcryptjs';
import crypto from 'crypto';

export const RESET_TOKEN_TTL_MS = 60 * 60 * 1000; // 1 hour

export async function hashPassword(plain) {
  return bcrypt.hash(String(plain), 10);
}

export async function verifyPassword(plain, hash) {
  return bcrypt.compare(String(plain || ''), String(hash || ''));
}

export function generateResetToken() {
  return crypto.randomBytes(32).toString('hex');
}

export function hashResetToken(token) {
  return crypto.createHash('sha256').update(String(token)).digest('hex');
}

export function isValidPassword(pw) {
  return typeof pw === 'string' && pw.length >= 8;
}
