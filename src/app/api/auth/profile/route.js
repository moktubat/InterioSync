import { NextResponse } from 'next/server';
import { getSession } from '@/lib/session';
import { getCollection } from '@/lib/store';
import { profileSchema } from '@/lib/validation';
import { sendAccountUpdatedEmail } from '@/lib/email';

const SENSITIVE = ['password', 'passwordResetTokenHash', 'passwordResetExpires', 'refreshTokenHash', 'refreshTokenExpires'];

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
      const { password, passwordResetTokenHash, passwordResetExpires, refreshTokenHash, refreshTokenExpires, ...safe } = user;
      return NextResponse.json({ user: safe, changed: false });
    }

    await users.findByIdAndUpdate(user._id, update);
    const updated = { ...user, ...update };
    const { password, passwordResetTokenHash, passwordResetExpires, refreshTokenHash, refreshTokenExpires, ...safe } = updated;

    if (update.name) {
      await sendAccountUpdatedEmail(user.email, { name: update.name });
    }
    return NextResponse.json({ user: safe, changed: true });
  } catch (err) {
    console.error('[auth] profile update failed:', err.message);
    return NextResponse.json({ error: 'Could not update your profile. Please try again.' }, { status: 500 });
  }
}
