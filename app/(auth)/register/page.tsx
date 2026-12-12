import Link from 'next/link';
import { redirect } from 'next/navigation';
import { ArrowRight, Building2, Handshake } from 'lucide-react';
import { SiteNav } from '@/components/marketing/site-nav';
import { Brand } from '@/components/v2/brand';
import { WorkspaceChoice } from '@/components/v2/workspace-choice';
import { Tx } from '@/components/i18n/tx';
import { ShieldCheck } from 'lucide-react';

const workspaces = [
  {
    title: 'Hotels',
    description: 'Bring purchasing together, source supply, and manage approvals across your properties.',
    href: '/hotels/signup',
    action: 'Start hotel registration',
    icon: Building2,
    role: 'hotel',
  },
  {
    title: 'Vendors',
    description: 'Present eligible products and respond to hospitality procurement requests.',
    href: '/suppliers/signup',
    action: 'Start vendor registration',
    icon: Handshake,
    role: 'supplier',
  },
];

export default async function Register({ searchParams }: { searchParams: Promise<{ choose?: string; reason?: string; type?: string }> }) {
  const params = await searchParams;
  const choosing = params.choose === '1';
  const type = params.type;

  // Direct role entry: a typed link (e.g. /register?type=supplier) sends the
  // user straight into the Clerk signup flow for that role. The role is baked
  // into Clerk unsafeMetadata by ActorSignup, so they are never asked to pick
  // Hotel vs Supplier a second time.
  if (type === 'hotel') return redirect('/hotels/signup');
  if (type === 'supplier') return redirect('/suppliers/signup');

  // Development-only review path for environments without Clerk. Never active
  // in a production build, and it writes no organisation or identity record.
  const localPreview = process.env.NODE_ENV !== 'production' && process.env.NEXT_PUBLIC_HOVIN_LOCAL_PREVIEW === '1';

  // A signed-in account with no workspace is already inside the auth journey.
  // Do not show the public marketing header or ask them to sign up / sign in
  // again. This is one continuation step: choose the workspace to provision.
  if (choosing) {
    return (
      <main className="hv-auth-page">
        <div className="hv-auth-shell hv-auth-shell-login">
          <section className="hv-auth-story">
            <Link href="/" className="hv-auth-logo" aria-label="HOTELSVENDORS home"><Brand /></Link>
            <div className="hv-auth-story-copy">
              <h1>One last step to open your workspace.</h1>
              <p>Your account is signed in. Choose the type of organisation that owns this workspace, then complete its organisation profile.</p>
            </div>
            <div className="hv-auth-trust">
              <span><ShieldCheck size={17} /></span>
              <div><strong>Your sign-in is already valid.</strong><p>You do not need to create another account or sign in again.</p></div>
            </div>
          </section>
          <section className="hv-auth-form-panel" aria-labelledby="workspace-choice-title">
            <div className="hv-auth-form-heading">
              <h2 id="workspace-choice-title">Choose your workspace.</h2>
              <p>Select the organisation type for this account. Public registration is limited to hotels and vendors.</p>
            </div>
            <WorkspaceChoice reason={params.reason} preview={localPreview} />
          </section>
        </div>
      </main>
    );
  }

  return (
    <>
      <SiteNav />
      <main className="hv-register-page">
        <section className="hv-register-intro" aria-labelledby="register-title">
          <div className="shell hv-register-intro-inner">
            <div className="hv-register-copy">
              <span className="hv-register-eyebrow"><Tx text="HotelsVendors · Egypt" /></span>
              <h1 id="register-title"><Tx text="Put the right organisation on the right side of the commercial record." /></h1>
              <p><Tx text="Hotels create controlled demand and approvals. Vendors receive only the sourcing work they are eligible to fulfil." /></p>
            </div>
            <div className="hv-register-photo" role="img" aria-label="A bright, premium hotel suite overlooking the sea" />
          </div>
        </section>

        <section className="hv-register-options" aria-labelledby="workspace-title">
          <div className="shell">
            <div className="hv-register-section-heading">
              <div>
                <span className="hv-register-eyebrow"><Tx text="Get started" /></span>
                <h2 id="workspace-title"><Tx text="Choose your operating workspace" /></h2>
              </div>
              <p><Tx text="Public registration is limited to the two organisations that create and respond to procurement work." /></p>
            </div>
            <div className="hv-register-layer" aria-labelledby="procurement-roles-title">
              <div className="hv-register-layer-heading">
                <span className="hv-register-layer-index">01</span>
                <div><h3 id="procurement-roles-title"><Tx text="Commercial workspaces" /></h3><p><Tx text="One protected workflow connects the hotel requirement and the eligible Vendor response." /></p></div>
              </div>
              <div className="hv-register-card-grid" aria-label="Choose a workspace">
                {choosing ? <WorkspaceChoice reason={params.reason} preview={localPreview} /> : workspaces.map(({ title, description, href, action, icon: Icon, role }) => (
                  <Link className="card entry-card hv-register-card" href={href} key={role} aria-label={title}>
                    <span className="hv-register-icon"><Icon size={21} aria-hidden="true" /></span>
                    <h3><Tx text={title} /></h3>
                    <p><Tx text={description} /></p>
                    <span className="hv-register-action"><Tx text={action} /><ArrowRight size={16} aria-hidden="true" /></span>
                  </Link>
                ))}
              </div>
            </div>
          </div>
        </section>
      </main>
    </>
  );
}
