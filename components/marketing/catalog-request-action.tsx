'use client';

import { SignInButton, useAuth } from '@clerk/nextjs';
import { ArrowRight } from 'lucide-react';
import Link from 'next/link';

export function CatalogRequestAction({
  catalogId,
  name,
}: {
  catalogId: string;
  name: string;
}) {
  const { isLoaded, isSignedIn } = useAuth();
  const search = new URLSearchParams();
  search.set('itemName', name.slice(0, 240));
  search.set('catalogRef', catalogId);
  const target = `/workspace/marketplace?${search.toString()}`;
  const content = (
    <>
      <span>Request this product</span>
      <ArrowRight size={17} aria-hidden="true" />
    </>
  );
  if (isLoaded && isSignedIn) {
    return (
      <Link className="btn btn-blue" href={target}>
        {content}
      </Link>
    );
  }
  return (
    <SignInButton mode="modal" forceRedirectUrl={target} signUpForceRedirectUrl={target}>
      <button type="button" className="btn btn-blue">
        {content}
      </button>
    </SignInButton>
  );
}
