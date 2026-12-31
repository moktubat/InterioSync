import { NextResponse } from 'next/server';
import { getSession } from '@/lib/session';
import { getCollection } from '@/lib/store';
import { profileSchema } from '@/lib/validation';
import { sendAccountUpdatedEmail } from '@/lib/email';

const SENSITIVE = ['password', 'passwordResetTokenHash', 'passwordResetExpires', 'refreshTokenHash', 'refreshTokenExpires'];
function stripSensitive(doc) {
  // toObject() first · a shallow spread of a mongoose document copies mongoose
  // internals ($__, _doc) instead of the schema fields and leaks the
  // credential hashes. Memory-mode users are already plain objects.
  const plain = typeof doc.toObject === 'function' ? doc.toObject() : { ...doc };
  SENSITIVE.forEach((k) => delete plain[k]);
  return plain;
}

/*
 * Profile update for the signed-in user (display name, avatar). The role,
 * email and password are intentionally not editable here.
 */
export async function PATCH(req) {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: 'Not signed in' }, { status: 401 });

  const parsed = profileSchema.safeParse(await req.json().catch(() => ({})));
  if (!parsed.success) {
    const issue = parsed.error.issues[0];
    return NextResponse.json({ error: issue.message }, { status: 400 });
  }

  try {
    const users = await getCollection('users');
    const user = await users.findById(session._id);
    if (!user) return NextResponse.json({ error: 'Account not found' }, { status: 404 });

    const update = {};
    if (parsed.data.name != null && parsed.data.name !== user.name) update.name = parsed.data.name;
    if (parsed.data.avatar != null && parsed.data.avatar !== '') update.avatar = parsed.data.avatar;

    if (Object.keys(update).length === 0) {
      return NextResponse.json({ user: stripSensitive(user), changed: false });
    }

    await users.findByIdAndUpdate(user._id, update);
    const updated = { ...(typeof user.toObject === 'function' ? user.toObject() : user), ...update };
    const safe = stripSensitive(updated);

    if (update.name) {
      await sendAccountUpdatedEmail(user.email, { name: update.name });
    }
    return NextResponse.json({ user: safe, changed: true });
  } catch (err) {
    console.error('[auth] profile update failed:', err.message);
    return NextResponse.json({ error: 'Could not update your profile. Please try again.' }, { status: 500 });
  }
}
