import { RegisterExperience } from '@/components/auth/register-experience';

export default async function Register({ searchParams }: { searchParams: Promise<{ choose?: string; reason?: string }> }) {
  const params = await searchParams;
  const choosing = params.choose === '1';
  // Development-only review path for environments without Clerk. Never active
  // in a production build, and it writes no organization or identity record.
  const localPreview = process.env.NODE_ENV !== 'production' && process.env.NEXT_PUBLIC_HOVIN_LOCAL_PREVIEW === '1';
  return <RegisterExperience choosing={choosing} reason={params.reason} localPreview={localPreview} />;
}
