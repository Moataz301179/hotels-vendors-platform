'use client';

import { useState, type ReactNode } from 'react';
import { useSearchParams } from 'next/navigation';
import { Activity, ClipboardCheck, DatabaseZap, FileSearch, ShieldCheck } from 'lucide-react';
import { AdminClient } from '@/components/v2/admin-client';
import { AdminOperationsConsole } from '@/components/v2/admin-operations-console';
import { AdminControls } from '@/components/v2/admin-controls';
import { AdminOperationsOverview } from '@/components/v2/admin-operations-overview';
import { DirectoryCandidateReview } from '@/components/v2/directory-candidate-review';
import { DirectorySourceGovernance } from '@/components/v2/directory-source-governance';
import { PendingUserReview } from '@/components/v2/pending-user-review';
import { TaxVerificationQueue } from '@/components/v2/tax-verification-queue';
import { FunderAccountProvisioning } from '@/components/v2/funder-account-provisioning';
import { AdminFeeInvoices } from '@/components/v2/admin-fee-invoices';
import { ReleaseIdentity } from '@/components/v2/release-identity';
import { RequirementMatching } from '@/components/v2/requirement-matching';
import { SupplierContractRegister } from '@/components/v2/supplier-contract-register';
import { SupplierVerificationReview } from '@/components/v2/supplier-verification-review';
import { CatalogPublicationReview } from '@/components/v2/catalog-publication-review';

type WorkspaceMode = 'operations' | 'health' | 'trust' | 'catalogue' | 'register' | 'governance';

const modes: Array<{ id: WorkspaceMode; label: string; short: string; description: string; icon: typeof DatabaseZap }> = [
  // Operations leads: an administrator opening this desk most often needs the
  // transaction flow — order counts and detail, returns, tracking and account
  // state — before the governance queues.
  { id: 'operations', label: 'Operations', short: 'Operations', description: 'Activity monitor, the decisions the machine makes on its own, and the exceptions that still need a person.', icon: Activity },
  { id: 'health', label: 'Network health', short: 'Health', description: 'Review queues, recorded settlement status and the running release identity.', icon: DatabaseZap },
  { id: 'trust', label: 'Trust & access', short: 'Trust', description: 'Review organizations, Vendor verification and activity records.', icon: ShieldCheck },
  { id: 'catalogue', label: 'Catalogue governance', short: 'Catalogue', description: 'The exception path: sources, candidates and listings the autonomy policy could not decide on its own.', icon: FileSearch },
  { id: 'register', label: 'Contracting register', short: 'Register', description: 'Review target organizations by operating area before any commercial relationship exists.', icon: ShieldCheck },
  { id: 'governance', label: 'Policy controls', short: 'Policy', description: 'Define scoped hotel controls only when policy changes are deliberate and auditable.', icon: ClipboardCheck },
];

/**
 * The three limits this desk operates inside. They are properties of the
 * system, not slogans, so they sit on the header as a read-only record the
 * administrator checks before acting — the earlier version stacked them as
 * bullet points under a marketing headline.
 */
const boundaries: Array<{ term: string; state: string }> = [
  { term: 'Tenant boundaries', state: 'Enforced' },
  { term: 'Catalogue publication', state: 'Needs provenance' },
  { term: 'Funder decisions', state: 'External' },
];

function Panel({ children, id, labelledBy }: { children: ReactNode; id: string; labelledBy: string }) {
  return <section className="admin-command-panel" id={id} role="tabpanel" aria-labelledby={labelledBy}>{children}</section>;
}

export function AdminCommandCenter() {
  const searchParams = useSearchParams();
  const requestedMode = searchParams.get('mode');
  const initialMode = requestedMode && modes.some((item) => item.id === requestedMode) ? requestedMode as WorkspaceMode : 'operations';
  const [mode, setMode] = useState<WorkspaceMode>(initialMode);
  const [seenMode, setSeenMode] = useState(initialMode);
  if (seenMode !== initialMode) {
    setSeenMode(initialMode);
    setMode(initialMode);
  }
  const active = modes.find((item) => item.id === mode)!;

  return <div className="admin-command-center">
    <header className="admin-command-hero">
      <div className="admin-command-identity">
        <span className="eyebrow">Platform administration</span>
        <h1>Network desk</h1>
        <p>Protect access, source quality and policy boundaries, and keep the audit evidence. This desk never creates a hotel purchase, Vendor offer or funder decision.</p>
      </div>
      <dl className="admin-command-bounds" aria-label="Administration boundaries">
        {boundaries.map((boundary) => (
          <div key={boundary.term}>
            <dt>{boundary.term}</dt>
            <dd>{boundary.state}</dd>
          </div>
        ))}
      </dl>
    </header>

    <div className="admin-command-tabs" role="tablist" aria-label="Administration work modes">
      {modes.map((item) => {
        const Icon = item.icon;
        const selected = mode === item.id;
        return <button key={item.id} id={`admin-tab-${item.id}`} type="button" role="tab" aria-selected={selected} aria-controls={`admin-panel-${item.id}`} title={item.description} onClick={() => setMode(item.id)}>
          <Icon aria-hidden="true" /><span>{item.label}</span>
        </button>;
      })}
    </div>

    <p className="admin-command-context"><strong>{active.label}.</strong> {active.description}</p>

    {mode === 'operations' && <Panel id="admin-panel-operations" labelledBy="admin-tab-operations"><AdminOperationsConsole /></Panel>}
    {mode === 'health' && <Panel id="admin-panel-health" labelledBy="admin-tab-health"><AdminOperationsOverview /><ReleaseIdentity /></Panel>}
    {mode === 'trust' && <Panel id="admin-panel-trust" labelledBy="admin-tab-trust"><div className="admin-command-stack"><PendingUserReview /><TaxVerificationQueue /><FunderAccountProvisioning /><SupplierVerificationReview /><AdminClient /><AdminFeeInvoices /></div></Panel>}
    {mode === 'catalogue' && <Panel id="admin-panel-catalogue" labelledBy="admin-tab-catalogue"><div className="admin-command-stack"><CatalogPublicationReview /><DirectorySourceGovernance /><DirectoryCandidateReview /><RequirementMatching /></div></Panel>}
    {mode === 'register' && <Panel id="admin-panel-register" labelledBy="admin-tab-register"><SupplierContractRegister /></Panel>}
    {mode === 'governance' && <Panel id="admin-panel-governance" labelledBy="admin-tab-governance"><div className="admin-command-stack"><div className="admin-command-notice"><strong>Policy changes are deliberate.</strong><span>Start only after selecting the hotel organization affected. Every permission, approval rule and department scope is recorded.</span></div><AdminControls /></div></Panel>}
  </div>;
}
