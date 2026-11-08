import Link from 'next/link';
import { ArrowUpRight, ShieldCheck } from 'lucide-react';
import { SignOutButton } from '@clerk/nextjs';
import { Brand } from '@/components/v2/brand';

/**
 * Explicit terminal state for a signed-in Clerk user whose verified email does
 * not resolve to an active organization record. Before this page existed the
 * completion handoff redirected straight back to /login, which read as
 * "authentication is broken" and gave the operator no way forward.
 *
 * This page never provisions, elevates or rebinds an account. It explains the
 * three legitimate routes and offers a signed-out way to use another identity.
 */
export default function AuthUnlinked() {
  return (
    <main className="hv-auth-page">
      <div className="hv-auth-shell hv-auth-shell-login">
        <section className="hv-auth-story">
          <Link href="/" className="hv-auth-logo" aria-label="HOTELSVENDORS home"><Brand /></Link>
          <div className="hv-auth-story-copy">
            <h1>Your account is not linked to a workspace.</h1>
            <p>You signed in successfully, but this email address has no active HotelsVendors organization role. Nothing was changed and no access was granted.</p>
          </div>
          <div className="hv-auth-trust">
            <span><ShieldCheck size={17} /></span>
            <div>
              <strong>Access follows your organization role.</strong>
              <p>Hotel and Vendor accounts are created during registration. Carrier, funder and administrator access is provisioned by HOTELSVENDORS and cannot be self-assigned.</p>
            </div>
          </div>
        </section>
        <section className="hv-auth-form-panel" aria-labelledby="hv-unlinked-title">
          <div className="hv-auth-form-heading">
            <h2 id="hv-unlinked-title">What to do next</h2>
            <p>Choose the route that matches how your organization is set up.</p>
          </div>
          <div className="hv-auth-switch">
            <Link href="/register" className="btn btn-blue">Create a hotel or vendor account <ArrowUpRight size={13} /></Link>
          </div>
          <SignOutButton redirectUrl="/login">
            <button type="button" className="btn btn-ghost">Sign out and use a different account</button>
          </SignOutButton>
          <p className="hv-auth-legal">
            If this account should already have access, contact your organization administrator or
            {' '}<Link href="/support">support</Link>. Do not create a second account for the same organization —
            duplicate accounts are rejected during provisioning.
          </p>
        </section>
      </div>
    </main>
  );
}
