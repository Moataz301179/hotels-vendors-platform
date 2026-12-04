import { safeReturnPath } from '@/lib/auth/return-path';
import { authContinuePath, clerkCallbackContinuePath } from '@/lib/auth/clerk-routing';
import { LoginExperience } from '@/components/auth/login-experience';

type LoginProps = { searchParams: Promise<{ redirect_url?: string; sign_in_force_redirect_url?: string }> };

type WorkspaceFocus = 'hotel' | 'supplier' | 'carrier' | 'funder' | 'network';

function resolveWorkspaceFocus(returnTo: string): WorkspaceFocus {
  if (returnTo.includes('/supplier') || returnTo.includes('/marketplace')) return 'supplier';
  if (returnTo.includes('/carrier')) return 'carrier';
  if (returnTo.includes('/funding') || returnTo.includes('/factoring')) return 'funder';
  if (returnTo.includes('/hotel') || returnTo.includes('/dashboard') || returnTo.includes('/orders')) return 'hotel';
  return 'network';
}

export default async function Login({ searchParams }: LoginProps) {
  const params = await searchParams;
  const returnTo = safeReturnPath(params.redirect_url);
  const continueUrl = clerkCallbackContinuePath(params.sign_in_force_redirect_url) ?? authContinuePath(returnTo);
  const workspaceFocus = resolveWorkspaceFocus(returnTo);
  return <LoginExperience workspaceFocus={workspaceFocus} continueUrl={continueUrl} />;
}
