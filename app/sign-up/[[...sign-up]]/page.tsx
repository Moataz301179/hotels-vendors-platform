import type { Metadata } from 'next';
import { redirect } from 'next/navigation';

export const metadata: Metadata = {
  title: 'Redirecting to sign up',
  robots: { index: false, follow: false },
};

// Canonical public registration route is /register. Clerk keeps its catch-all
// mounted there; /sign-up must never render a duplicate page that can be
// indexed or create two browser history entries for the same action.
export default function SignUpRedirect() {
  redirect('/register');
}
