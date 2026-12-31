'use client';

import { useState } from 'react';
import { Copy, CheckCircle2, Smartphone, Phone } from 'lucide-react';

type OlivRole = 'HOTEL' | 'SUPPLIER';

interface OlivCreditLineStepProps {
  role: OlivRole;
  onComplete: () => void;
}

const REFERRAL_CODE = 'CHV000';

/**
 * Oliv credit-line onboarding step.
 *
 * Guides the user to the Oliv mobile app with a prominent, copyable referral
 * code (CHV000). HotelsVendors cannot force-lock fields inside a third-party
 * app; confirmation is self-reported by the user and recorded locally.
 * No Oliv credentials or account data are collected or stored by HotelsVendors.
 */
export function OlivCreditLineStep({ role, onComplete }: OlivCreditLineStepProps) {
  const [copied, setCopied] = useState(false);
  const [confirmed, setConfirmed] = useState(false);

  const isHotel = role === 'HOTEL';
  const article = isHotel ? 'a hotel' : 'a vendor';

  const copyReferral = async () => {
    await navigator.clipboard.writeText(REFERRAL_CODE);
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  };

  const handleConfirm = () => {
    setConfirmed(true);
    onComplete();
  };

  const confirmLabel = confirmed ? 'Confirmed - continue' : 'I have entered CHV000 in Oliv';

  return (
    <section className="card workspace-onboarding" style={{ padding: 24 }}>
      <div className="eyebrow">{isHotel ? 'Hotel credit line' : 'Vendor credit line'}</div>
      <h2>Oliv - working capital for your organisation</h2>
      <p className="muted">
        Oliv is a licensed funder that provides credit lines to {article} on the HotelsVendors network.
        HotelsVendors does not lend, underwrite, or guarantee any facility - your contract is with Oliv alone.
      </p>

      <div className="oliv-step-card" style={{ border: '1px solid var(--line)', borderRadius: 12, padding: 20, marginTop: 16, background: 'var(--surface)' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 16 }}>
          <div style={{ width: 40, height: 40, borderRadius: 10, background: 'rgba(99, 102, 241, 0.1)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <Smartphone size={20} style={{ color: 'var(--pal-sage)' }} />
          </div>
          <div>
            <div style={{ fontWeight: 700, fontSize: 16 }}>Install the Oliv mobile app</div>
            <div style={{ fontSize: 13, color: 'var(--muted)' }}>
              Download Oliv from your app store and open it to begin credit-line onboarding.
            </div>
          </div>
        </div>

        <div style={{ marginBottom: 16 }}>
          <div style={{ fontWeight: 700, fontSize: 14, marginBottom: 8, display: 'flex', alignItems: 'center', gap: 8 }}>
            <Phone size={14} style={{ color: 'var(--ink)' }} />
            Referral code to enter during Oliv onboarding
          </div>
          <div style={{ display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap' }}>
            <div style={{
              display: 'inline-flex', alignItems: 'center', gap: 8, padding: '10px 16px',
              background: 'var(--ink)', color: 'var(--pal-ivory)', borderRadius: 8,
              fontFamily: 'var(--font-mono, ui-monospace, monospace)', fontSize: 18, fontWeight: 700,
              letterSpacing: '0.05em', border: '1px solid var(--line)',
            }}>
              {REFERRAL_CODE}
            </div>
            <button type="button" onClick={copyReferral} style={{
              display: 'inline-flex', alignItems: 'center', gap: 6, padding: '8px 14px',
              border: '1px solid var(--line)', borderRadius: 8, background: 'transparent',
              fontSize: 13, cursor: 'pointer', color: 'var(--ink)',
            }} disabled={copied}>
              <Copy size={14} /> {copied ? 'Copied' : 'Copy code'}
            </button>
          </div>
          <p style={{ fontSize: 12, color: 'var(--muted)', marginTop: 8 }}>
            Enter <strong>{REFERRAL_CODE}</strong> when Oliv asks for a referral code during its own onboarding.
          </p>
        </div>

        <div style={{ marginBottom: 16, paddingTop: 16, borderTop: '1px solid var(--line)' }}>
          <div style={{ fontWeight: 700, fontSize: 14, marginBottom: 8 }}>
            Confirm you continued in Oliv
          </div>
          <p style={{ fontSize: 13, color: 'var(--muted)', marginBottom: 12 }}>
            HotelsVendors cannot see Oliv's application fields or force-lock them inside a third-party app.
            Confirm below once you have entered the referral code and completed Oliv's onboarding steps.
          </p>
          <button type="button" onClick={handleConfirm} disabled={confirmed} style={{
            display: 'inline-flex', alignItems: 'center', gap: 8, padding: '10px 18px',
            background: confirmed ? 'var(--muted)' : 'var(--ink)', color: 'var(--pal-ivory)',
            border: 'none', borderRadius: 8, fontSize: 14, fontWeight: 600,
            cursor: confirmed ? 'not-allowed' : 'pointer',
          }}>
            <CheckCircle2 size={16} /> {confirmLabel}
          </button>
        </div>
      </div>

      <div style={{ marginTop: 16, fontSize: 12, color: 'var(--muted)' }}>
        <p>
          <strong>What happens next:</strong> After Oliv reviews your application, the funder decides your
          credit limit, pricing and terms independently. HotelsVendors shows nothing about Oliv's decision
          until you or Oliv records it here.
        </p>
        <p>
          If you do not wish to apply for a credit line now, you can still use your workspace to record
          requirements and approvals. Purchasing opens once a credit line is in place on your account.
        </p>
      </div>
    </section>
  );
}
