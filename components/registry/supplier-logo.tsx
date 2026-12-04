'use client';

import { useState } from 'react';

function initials(name: string) {
  return name.split(/\s+/).filter(Boolean).slice(0, 2).map((part) => part[0]?.toUpperCase()).join('') || '—';
}

export function SupplierLogo({ name, src, className, imageClassName }: { name: string; src?: string | null; className?: string; imageClassName?: string }) {
  // Track which src failed instead of resetting state in an effect.
  const [failedSrc, setFailedSrc] = useState<string | null>(null);
  const failed = failedSrc !== null && failedSrc === src;
  return <span className={className} aria-hidden="true">
    {src && !failed ? <img src={src} alt="" className={imageClassName} loading="lazy" decoding="async" onError={() => setFailedSrc(src)} /> : <span>{initials(name)}</span>}
  </span>;
}
