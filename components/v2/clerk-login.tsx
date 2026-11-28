'use client';

import { SignIn, useAuth } from '@clerk/nextjs';
import { useRouter } from 'next/navigation';
import { useEffect } from 'react';

export function ClerkLogin({ continueUrl }: { continueUrl: string }) {
  const devBypass = process.env.NEXT_PUBLIC_HV_DEV_AUTH_BYPASS === 'true';
  if (devBypass) return <DevLogin continueUrl={continueUrl} />;
  return <ClerkLoginInner continueUrl={continueUrl} />;
}

function DevLogin({ continueUrl }: { continueUrl: string }) {
  return (
    <form className="space-y-3" onSubmit={async (e) => {
      e.preventDefault();
      const form = e.currentTarget as HTMLFormElement;
      const email = (form.elements.namedItem('email') as HTMLInputElement).value;
      await fetch('/api/dev-auth/login', { method:'POST', headers:{'content-type':'application/json'}, body: JSON.stringify({ email }) });
      window.location.href = continueUrl;
    }}>
      <label className="block text-sm">Dev email<input name="email" className="mt-1 w-full border p-2" defaultValue="hotel.test@local.hv" /></label>
      <button className="btn btn-blue" type="submit">Sign in (dev bypass)</button>
    </form>
  );
}

function ClerkLoginInner({ continueUrl }: { continueUrl: string }) {
  const { isLoaded, isSignedIn } = useAuth();
  const router = useRouter();
  useEffect(() => {
    if (isLoaded && isSignedIn) router.replace(continueUrl);
  }, [continueUrl, isLoaded, isSignedIn, router]);
  if (!isLoaded || isSignedIn) return <div className="hv-clerk-loading" role="status"><span />Opening your workspace…</div>;
  return <SignIn path="/login" routing="path" forceRedirectUrl={continueUrl} signUpUrl="/register" withSignUp={false} transferable={false} oauthFlow="redirect" appearance={{ variables: { colorPrimary: '#315f8b', colorBackground: '#fbfbf8', borderRadius: '3px' }, elements: { logoBox: { display: 'none' } } }} />;
}
