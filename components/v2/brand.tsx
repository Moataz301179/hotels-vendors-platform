import { BrandMark } from './brand-mark';

/** Shared wordmark for public pages, authentication and workspaces.
 *  One asset, inheriting the ink of whatever ground it sits on. */
export function Brand() {
  return (
    <span className="hv-brand-lockup" role="img" aria-label="HOTELS VENDORS — THE MARKET CHANGER">
      <BrandMark className="hv-brand-logo" />
    </span>
  );
}
