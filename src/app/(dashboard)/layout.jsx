import { redirect } from 'next/navigation';
import { getSession } from '@/lib/session';
import { connectDB } from '@/lib/store';
import AppShell from '@/component/common/AppShell';

export default async function AppLayout({ children }) {
  const mode = await connectDB();
  const user = await getSession();
  if (!user) redirect('/login');
  return <AppShell user={user} mode={mode}>{children}</AppShell>;
}
