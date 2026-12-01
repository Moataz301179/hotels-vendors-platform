'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';

/**
 * Legacy path. Product name is Cost Control Plane at /cost-control.
 * "Pre-PO" is not an accepted product name.
 */
export default function LegacyPrePoRedirectPage() {
  const router = useRouter();
  useEffect(() => {
    router.replace('/cost-control');
  }, [router]);
  return (
    <p role="status" className="workspace-empty">
      Opening Cost Control Plane…
    </p>
  );
}
