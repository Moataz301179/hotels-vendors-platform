"use client";
import { useAuth as useClerkAuth } from "@clerk/nextjs";
export function useAuth() {
  const dev = process.env.NEXT_PUBLIC_HV_DEV_AUTH_BYPASS === 'true';
  if (dev) return { isLoaded: true, isSignedIn: true, userId: 'dev' } as any;
  return useClerkAuth();
}
