'use client';

import { SignIn, useAuth, useClerk } from '@clerk/nextjs';
import { useRouter, useSearchParams } from 'next/navigation';
import { useEffect } from 'react';

export function ClerkLogin({ continueUrl }: { continueUrl: string }) {
  const { isLoaded, isSignedIn } = useAuth();
  const { signOut } = useClerk();
  const router = useRouter();
  // HOVIN hands the web desk a short-lived Clerk sign-in ticket
  // (`__clerk_ticket`, owner report 2026-12-29). When a ticket is present it
  // names the exact account to open as, so an older browser session must not
  // take precedence over it — sign that session out first and let <SignIn>
  // redeem the ticket.
  const ticket = useSearchParams().get('__clerk_ticket');
  useEffect(() => {
    if (!isLoaded) return;
    if (ticket) {
      if (isSignedIn) void signOut();
      return;
    }
    if (isSignedIn) router.replace(continueUrl);
  }, [continueUrl, isLoaded, isSignedIn, router, signOut, ticket]);

  if (ticket) {
    if (!isLoaded || isSignedIn) return <div className="hv-clerk-loading" role="status"><span />Opening your workspace…</div>;
  } else if (!isLoaded || isSignedIn) {
    return <div className="hv-clerk-loading" role="status"><span />Opening your workspace…</div>;
  }
  return <SignIn path="/login" routing="path" forceRedirectUrl={continueUrl} signUpUrl="/register" withSignUp={false} transferable={false} oauthFlow="redirect" appearance={{ variables: { colorPrimary: 'var(--ink)', colorBackground: 'var(--pal-ivory)', borderRadius: '3px' }, elements: { logoBox: { display: 'none' } } }} />;
}
