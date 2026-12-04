import Image from 'next/image';

/** Shared wordmark for public pages, authentication and workspaces. */
export function Brand() {
  return (
    <span className="hv-brand-lockup" role="img" aria-label="HOTELS VENDORS — THE MARKET CHANGER">
      <Image className="hv-brand-logo hv-brand-logo-ink" src="/logo-nav-ink.svg" alt="" width={183} height={42} />
      <Image className="hv-brand-logo hv-brand-logo-paper" src="/logo-nav-paper.svg" alt="" width={183} height={42} />
    </span>
  );
}
