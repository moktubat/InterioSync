import { redirect } from 'next/navigation';
import { getSession } from '@/lib/session';
import { connectDB } from '@/lib/store';
import AppShell from '@/component/common/AppShell';

// Session- and database-dependent: render at request time, never statically
// prerender at build time (so `next build` works without a live MongoDB).
export const dynamic = 'force-dynamic';

export default async function AppLayout({ children }) {
  const mode = await connectDB();
  const user = await getSession();
  if (!user) redirect('/login');
  return <AppShell user={user} mode={mode}>{children}</AppShell>;
}
