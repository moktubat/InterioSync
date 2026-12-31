import { redirect } from 'next/navigation';

// The root route only redirects into the auth-dependent app. Render it at
// request time instead of prerendering at build time, so `next build`
// never depends on (or mixes with) dev-server artifacts for this page.
export const dynamic = 'force-dynamic';

export default function Home() {
  redirect('/dashboard');
}
