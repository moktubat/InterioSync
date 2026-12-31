import { NextResponse } from 'next/server';
import crypto from 'node:crypto';
import { getSession } from '@/lib/session';
import { getCollection } from '@/lib/store';
import { hashPassword, isValidPassword } from '@/lib/password';
import { DEMO_PASSWORD } from '@/constants/roles';
import { plain } from '@/lib/notifications';

/*
 * Create a client login (Feature F) — owner / HR only.
 * POST /api/clients/<clientId>/login { email, password?, useDemoPassword? }
 * Creates a user with role 'client' linked via clientId; the generic
 * entity API can never create users (passwords only flow through here
 * and the auth routes, always bcrypt-hashed).
 */
export async function POST(req, { params }) {
  const user = await getSession();
  if (!user) return NextResponse.json({ error: 'Not signed in' }, { status: 401 });
  if (!['owner', 'hr_admin'].includes(user.role)) {
    return NextResponse.json({ error: 'Only the owner or HR can create client logins' }, { status: 403 });
  }

  const { id } = await params;
  const client = plain([await (await getCollection('clients')).findById(id)])[0];
  if (!client) return NextResponse.json({ error: 'Client not found' }, { status: 404 });

  const body = await req.json().catch(() => ({}));
  const email = typeof body.email === 'string' ? body.email.trim().toLowerCase() : '';
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return NextResponse.json({ error: 'Enter a valid email' }, { status: 400 });
  }
  const password = body.useDemoPassword ? DEMO_PASSWORD : body.password;
  if (!isValidPassword(password)) {
    return NextResponse.json({ error: 'Password must be at least 8 characters' }, { status: 400 });
  }

  const users = await getCollection('users');
  const existing = plain(await users.find({}));
  if (existing.some((u) => String(u.email).toLowerCase() === email)) {
    return NextResponse.json({ error: 'A login with this email already exists' }, { status: 409 });
  }
  if (existing.some((u) => u.role === 'client' && String(u.clientId) === String(id))) {
    return NextResponse.json({ error: 'This client already has a login' }, { status: 409 });
  }

  const created = plain([
    await users.create({
      _id: 'u_' + crypto.randomBytes(8).toString('hex'),
      name: client.name,
      email,
      password: await hashPassword(password),
      role: 'client',
      clientId: String(id),
      avatar: client.image || '/images/av-c1.png',
    }),
  ])[0];
  const { password: _pw, ...safe } = created;
  return NextResponse.json({ user: safe }, { status: 201 });
}
