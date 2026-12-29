/*
 * Owner account provisioning — idempotent and safe to run any number of times.
 *
 * - Creates the owner (role: 'owner') if missing, with a bcrypt-hashed initial
 *   password from OWNER_INITIAL_PASSWORD (default 'interio123' — change it
 *   after first sign-in or set the env var before provisioning).
 * - If the owner already exists, ONLY the profile identity (display name and
 *   role) is aligned; the password, email and any profile edits are preserved.
 * - Never stores plain-text passwords and never overwrites an existing owner's
 *   credentials.
 *
 * Run via:  npm run owner        (or automatically as part of `npm run seed`)
 */
import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';
import crypto from 'crypto';

export const OWNER_EMAIL = 'owner@interiosync.app';
export const OWNER_NAME = 'Owner Interiosync';

export async function provisionOwner() {
  const Users = mongoose.models.users || mongoose.model('users', new mongoose.Schema({}, { strict: false }));

  const existing = await Users.findOne({ email: OWNER_EMAIL });
  if (existing) {
    // Align identity only — never touch credentials or user data
    if (existing.name !== OWNER_NAME || existing.role !== 'owner') {
      await Users.updateOne({ _id: existing._id }, { $set: { name: OWNER_NAME, role: 'owner' } });
      return { created: false, updated: true, email: OWNER_EMAIL };
    }
    return { created: false, updated: false, email: OWNER_EMAIL };
  }

  const initialPassword = process.env.OWNER_INITIAL_PASSWORD || 'interio123';
  const passwordHash = await bcrypt.hash(initialPassword, 10);
  await Users.create({
    _id: 'owner-' + crypto.randomUUID(),
    name: OWNER_NAME,
    email: OWNER_EMAIL,
    role: 'owner',
    password: passwordHash,
    avatar: '/images/av-1.svg',
  });
  return { created: true, updated: false, email: OWNER_EMAIL };
}
