import type { Metadata } from 'next';
import { redirect } from 'next/navigation';

export const metadata: Metadata = {
  title: 'Redirecting to sign in',
  robots: { index: false, follow: false },
};

// Canonical public sign-in route is /login. Clerk keeps its catch-all mounted
// there; /sign-in must never render a duplicate page that can be indexed or
// create two browser history entries for the same action.
export default function SignInRedirect() {
  redirect('/login');
}
