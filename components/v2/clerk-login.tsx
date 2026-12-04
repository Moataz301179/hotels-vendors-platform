'use client';

import { SignIn, useAuth } from '@clerk/nextjs';
import { usePathname, useRouter } from 'next/navigation';
import { useEffect } from 'react';
import { useLanguage } from '@/lib/i18n/language-context';
import { clerkSignInPath } from '@/lib/auth/clerk-routing';

export function ClerkLogin({ continueUrl }: { continueUrl: string }) {
  const { t } = useLanguage();
  const { isLoaded, isSignedIn } = useAuth();
  const router = useRouter();
  const pathname = usePathname();
  useEffect(() => {
    if (isLoaded && isSignedIn) router.replace(continueUrl);
  }, [continueUrl, isLoaded, isSignedIn, router]);
  // Do not wait for useAuth() before mounting Clerk's own sign-in widget. The
  // previous loading gate created a circular wait where the form never mounted.
  if (isLoaded && isSignedIn) return <div className="hv-clerk-loading" role="status"><span />{t('auth.openWorkspace')}</div>;
  return <SignIn
    path={clerkSignInPath(pathname)}
    routing="path"
    forceRedirectUrl={continueUrl}
    signUpUrl="/register"
    withSignUp={false}
    transferable={false}
    oauthFlow="redirect"
    appearance={{
      variables: {
        colorPrimary: 'var(--hv-button-bg)',
        colorPrimaryForeground: 'var(--hv-button-text)',
        colorBackground: 'var(--hv-surface)',
        colorForeground: 'var(--hv-text-primary)',
        colorMuted: 'var(--hv-surface)',
        colorMutedForeground: 'var(--hv-text-secondary)',
        colorInput: 'var(--hv-canvas)',
        colorInputForeground: 'var(--hv-text-primary)',
        colorRing: 'var(--hv-border)',
        colorShadow: 'var(--hv-border)',
        colorBorder: 'var(--hv-border)',
        borderRadius: '0px',
      },
      elements: {
        logoBox: { display: 'none' },
        header: { display: 'none' },
        formButtonPrimary: {
          background: 'var(--hv-button-bg)',
          color: 'var(--hv-button-text)',
          border: '1px solid var(--hv-border)',
          boxShadow: 'none',
        },
      },
    }}
  />;
}
