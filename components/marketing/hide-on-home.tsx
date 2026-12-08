"use client";

import { usePathname } from "next/navigation";

/* The homepage carries its own header row inside the hero block, so the shared
   marketing nav steps aside there and stays everywhere else. */
export function HideOnHome({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  if (pathname === "/") return null;
  return <>{children}</>;
}
