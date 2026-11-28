'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect } from 'react';

const demoAuth = process.env.NEXT_PUBLIC_HV_DEMO_AUTH === '1' && process.env.NODE_ENV !== 'production';
let ClerkSignIn: any = null;
if (!demoAuth) {
  try { ClerkSignIn = require('@clerk/nextjs').SignIn; } catch {}
}

export function ClerkLogin({ continueUrl }: { continueUrl: string }) {
  const router = useRouter();
  useEffect(() => {
    if (demoAuth) router.replace('/dev-login');
  }, [router]);
  if (demoAuth) return <div className="hv-clerk-loading" role="status"><span />Local demo sign-in… <Link href="/dev-login">Open dev login</Link></div>;
  if (!ClerkSignIn) return <div className="hv-clerk-loading" role="status"><span />Sign-in unavailable.</div>;
  return <ClerkSignIn path="/login" routing="path" forceRedirectUrl={continueUrl} signUpUrl="/register" withSignUp={false} transferable={false} oauthFlow="redirect" appearance={{ variables: { colorPrimary: '#315f8b', colorBackground: '#fbfbf8', borderRadius: '3px' }, elements: { logoBox: { display: 'none' } } }} />;
}
