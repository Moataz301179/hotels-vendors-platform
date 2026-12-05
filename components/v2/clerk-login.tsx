'use client';

import { SignIn, useAuth } from '@clerk/nextjs';
import { usePathname, useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';

export function ClerkLogin({ continueUrl }: { continueUrl: string }) {
  const { isLoaded, isSignedIn } = useAuth();
  // The server renders this component with no Clerk state, so the first client
  // render must match it exactly. Rendering the Clerk widget before the mount
  // effect produced a hydration mismatch and the sign-in form never appeared.
  const [mounted, setMounted] = useState(false);
  useEffect(() => { setMounted(true); }, []);
  const router = useRouter();
  const pathname = usePathname();
  const mountPath = pathname?.startsWith('/sign-in') ? '/sign-in' : '/login';
  useEffect(() => {
    if (isLoaded && isSignedIn) router.replace(continueUrl);
  }, [continueUrl, isLoaded, isSignedIn, router]);
  if (!mounted) return null;
  if (!isLoaded || isSignedIn) return <div className="hv-clerk-loading" role="status"><span />Opening your workspace…</div>;
  return <SignIn path={mountPath} routing="path" forceRedirectUrl={continueUrl} signUpUrl="/register" withSignUp={false} transferable={false} oauthFlow="redirect" appearance={{ variables: { colorPrimary: '#473F50', colorBackground: '#fbfbf8', borderRadius: '3px' }, elements: { logoBox: { display: 'none' } } }} />;
}
