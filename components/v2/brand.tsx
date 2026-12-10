import Image from 'next/image';

/** Shared wordmark for public pages, authentication and workspaces. */
export function Brand() {
  return (
    <span className="hv-brand-lockup hv-brand-lockup-v2" role="img" aria-label="Hotels Vendors, Leaping the Market">
      <Image className="hv-brand-logo hv-brand-logo-ink" src="/logo-nav-ink.svg" alt="" width={183} height={42} />
      <Image className="hv-brand-logo hv-brand-logo-paper" src="/logo-nav-paper.svg" alt="" width={183} height={42} />
      <span className="hv-brand-words" aria-hidden="true">
        <span className="hv-brand-name">Hotels Vendors</span>
        <span className="hv-brand-tag">Leaping the market</span>
      </span>
    </span>
  );
}
