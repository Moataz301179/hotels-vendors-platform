import type { Metadata } from 'next';
import { ClerkProvider } from '@clerk/nextjs';
import '@fontsource/plus-jakarta-sans/400.css';
import '@fontsource/plus-jakarta-sans/500.css';
import '@fontsource/plus-jakarta-sans/600.css';
import '@fontsource/plus-jakarta-sans/700.css';
import './globals.css';
import { LanguageProvider } from '@/lib/i18n/language-context';

export const metadata: Metadata = {
  metadataBase: new URL('https://www.hotelsvendors.com'),
  title: {
    default: 'HOTELSVENDORS | Hospitality Procurement Network',
    template: '%s | HOTELSVENDORS',
  },
  description: 'HOTELSVENDORS helps hospitality teams bring purchasing demand together, source suppliers, compare quotes and review evidence-backed procurement opportunities.',
  openGraph: {
    title: 'HOTELSVENDORS | Hospitality Procurement Network',
    description: 'A hospitality procurement network for bringing purchasing demand together, sourcing suppliers and reviewing commercial opportunities.',
    type: 'website',
    url: '/',
    siteName: 'HOTELSVENDORS',
    images: [{ url: '/category-hotel-technology.jpg', width: 1920, height: 1080, alt: 'Connected hotel room representing the HOTELSVENDORS hospitality network' }],
  },
  twitter: {
    card: 'summary_large_image',
    title: 'HOTELSVENDORS | Hospitality Procurement Network',
    description: 'Bring hotel demand together, source suppliers and review procurement opportunities.',
    images: ['/category-hotel-technology.jpg'],
  },
};

export default async function RootLayout({children}:{children:React.ReactNode}){
  const demoAuth = process.env.NODE_ENV !== 'production' && (process.env.HV_DEMO_AUTH === '1' || process.env.HV_DEV_SIGNIN_ENABLED === '1');
  const clerkKey = process.env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY || '';
  const useClerk = !demoAuth && !!clerkKey && !clerkKey.includes('demo-oc-local');
  const body = <LanguageProvider>{children}</LanguageProvider>;
  return <html lang="en" data-theme="light"><body>{useClerk ? <ClerkProvider dynamic localization={{signIn:{start:{title:"Sign in to HOTELSVENDORS",titleCombined:"Sign in to HOTELSVENDORS"}},signUp:{start:{title:"Join HOTELSVENDORS",titleCombined:"Join HOTELSVENDORS"}}}}>{body}</ClerkProvider> : body}</body></html>
}
