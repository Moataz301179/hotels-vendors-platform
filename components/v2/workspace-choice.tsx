'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useLanguage } from '@/lib/i18n/language-context';
import { ArrowLeft, ArrowRight, Building2, Handshake, ShieldAlert } from 'lucide-react';

const choices = [
  { role: 'HOTEL' as const, title: 'Hotel workspace', detail: 'For properties and groups that create requirements and approve purchases.', icon: Building2 },
  { role: 'SUPPLIER' as const, title: 'Vendor workspace', detail: 'For businesses that respond to hospitality requests allocated to them.', icon: Handshake },
];

const errorCopy: Record<string, string> = {
  WORKSPACE_ROLE_CONFLICT:
    'This email already belongs to a workspace of another type. Use the matching workspace, or contact support to move the record.',
  IDENTITY_SERVICE_UNAVAILABLE:
    'The sign-in service is temporarily unavailable. Nothing was created and no data was lost. Retry shortly, or use the local preview.',
  WORKSPACE_NOT_CREATED:
    'The workspace could not be provisioned for this sign-in. Use the local preview, or contact support with the email you signed in with.',
};

function PreviewHandoff({ role, onBack }: { role: 'HOTEL' | 'SUPPLIER'; onBack: () => void }) {
  const label = role === 'HOTEL' ? 'Hotel workspace' : 'Vendor workspace';
  return (
    <div className="hv-preview-handoff">
      <p className="hv-preview-banner">LOCAL PREVIEW · NO ACCOUNT OR WORKSPACE WAS CREATED</p>
      <h3>{label} selected</h3>
      <p>
        With Clerk available, this is where the authenticated handoff continues to onboarding. The preview stops here
        so no organization record, tenant or permission is written without a real identity.
      </p>
      <ol className="hv-preview-steps">
        <li><span>01</span> Organization identity is bound to the verified sign-in.</li>
        <li><span>02</span> A tenant, its role and the two minimum permissions are provisioned.</li>
        <li><span>03</span> Onboarding opens with status <code>PENDING_VERIFICATION</code>.</li>
      </ol>
      <div className="hv-preview-actions">
        <button className="btn btn-blue" type="button" onClick={onBack}>
          <ArrowLeft size={15} /> Choose the other workspace
        </button>
        <Link href="/" className="hv-public-text-link">Return to the site <ArrowRight size={15} /></Link>
      </div>
    </div>
  );
}

export function WorkspaceChoice({ reason, preview = false }: { reason?: string; preview?: boolean }) {
  const [error, setError] = useState('');
  const [errorCode, setErrorCode] = useState('');
  const { tx } = useLanguage();
  const [busy, setBusy] = useState('');
  const [previewRole, setPreviewRole] = useState<'HOTEL' | 'SUPPLIER' | null>(null);

  async function choose(role: 'HOTEL' | 'SUPPLIER') {
    if (preview) {
      setPreviewRole(role);
      return;
    }
    setBusy(role);
    setError('');
    setErrorCode('');
    try {
      const response = await fetch('/api/v2/auth/workspace', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ role }),
      });
      const body = await response.json().catch(() => null) as { href?: unknown; error?: unknown } | null;
      if (response.status === 401) {
        window.location.assign('/login?redirect_url=%2Fregister%3Fchoose%3D1');
        return;
      }
      if (!response.ok || typeof body?.href !== 'string') {
        const code = typeof body?.error === 'string' ? body.error : 'WORKSPACE_NOT_CREATED';
        setErrorCode(code);
        setError(errorCopy[code] ?? errorCopy.WORKSPACE_NOT_CREATED);
        return;
      }
      window.location.assign(body.href);
    } catch {
      setErrorCode('IDENTITY_SERVICE_UNAVAILABLE');
      setError(errorCopy.IDENTITY_SERVICE_UNAVAILABLE);
    } finally {
      setBusy('');
    }
  }

  if (preview && previewRole) {
    return <PreviewHandoff role={previewRole} onBack={() => setPreviewRole(null)} />;
  }

  return <div className="hv-register-choice">
    <p className="workspace-status" role="status">
      {preview
        ? tx('Local review mode. Choosing a workspace only previews the next step; no organization is created.')
        : reason === 'unlinked'
          ? tx('This sign-in is valid, but it is not linked to a hotel or vendor workspace yet.')
          : tx('Your sign-in is complete. Choose the organization that will own this workspace.')}
    </p>
    {choices.map(({ role, title, detail, icon: Icon }) => (
      <button className="card entry-card hv-register-card" type="button" key={role} disabled={Boolean(busy)} onClick={() => choose(role)}>
        <span className="hv-register-icon"><Icon size={21} aria-hidden="true" /></span>
        <h3>{tx(title)}</h3>
        <p>{tx(detail)}</p>
        <span className="hv-register-action">{tx(busy === role ? 'Opening…' : preview ? 'Preview this workspace' : 'Use this workspace')}</span>
      </button>
    ))}
    {error ? (
      <div className="workspace-status workspace-status--error" role="alert">
        <ShieldAlert size={16} aria-hidden="true" />
        <span>{tx(error)}</span>
        <span className="workspace-status-actions">
          {errorCode === 'WORKSPACE_ROLE_CONFLICT'
            ? <Link href="/support">{tx('Contact support')}</Link>
            : <Link href="/login?redirect_url=%2Fregister%3Fchoose%3D1">{tx('Use a different account')}</Link>}
          <Link href="/support">{tx('Get help')}</Link>
        </span>
      </div>
    ) : null}
  </div>;
}
