'use client';

import { useEffect, useState } from 'react';

function initials(name: string) {
  return name.split(/\s+/).filter(Boolean).slice(0, 2).map((part) => part[0]?.toUpperCase()).join('') || '—';
}

export function SupplierLogo({ name, src, className, imageClassName }: { name: string; src?: string | null; className?: string; imageClassName?: string }) {
  const [failed, setFailed] = useState(false);
  useEffect(() => setFailed(false), [src]);
  return <span className={className} aria-hidden="true">
    {src && !failed ? <img src={src} alt="" className={imageClassName} loading="lazy" decoding="async" onError={() => setFailed(true)} /> : <span>{initials(name)}</span>}
  </span>;
}
