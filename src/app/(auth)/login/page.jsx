import LoginPage from '@/component/pages/auth/LoginPage';
import { connectDB, getMode } from '@/lib/store';

export const metadata = { title: 'Sign in — InterioSync' };
// The demo-mode flag depends on runtime env, so this page must never be
// statically prerendered at build time.
export const dynamic = 'force-dynamic';

export default async function Login() {
  await connectDB();
  // Demo credentials / one-click role login are only offered when running on
  // the built-in in-memory dataset (no MONGODB_URI configured at all).
  const demo = !process.env.MONGODB_URI && getMode() === 'memory';
  return <LoginPage demo={demo} />;
}
