import LoginPage from '@/component/pages/auth/LoginPage';
import { connectDB } from '@/lib/store';

export const metadata = { title: 'Sign in · InterioSync' };
// The demo flag depends on runtime env, so this page must never be
// statically prerendered at build time.
export const dynamic = 'force-dynamic';

export default async function Login() {
  // Establish the data layer (memory or mongo) up front for this request.
  await connectDB();
  // The public demo ("Explore the live demo") is offered in EVERY mode ·
  // in-memory AND MongoDB · so public visitors can look around without
  // credentials. The API route resolves demo logins only to the dedicated
  // demo accounts (never to real users), so this is safe for production.
  // Set ALLOW_DEMO_LOGIN=false in .env to hide the button and disable
  // demo login again.
  const demo = process.env.ALLOW_DEMO_LOGIN !== 'false';
  return <LoginPage demo={demo} />;
}
