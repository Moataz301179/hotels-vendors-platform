import type { Metadata } from 'next';
import { headers } from 'next/headers';
import { ClerkProvider } from '@clerk/nextjs';
import '@fontsource/plus-jakarta-sans/400.css';
import '@fontsource/plus-jakarta-sans/500.css';
import '@fontsource/plus-jakarta-sans/600.css';
import '@fontsource/plus-jakarta-sans/700.css';
import '@fontsource/plus-jakarta-sans/800.css';
import '@fontsource/montserrat/500.css';
import '@fontsource/montserrat/600.css';
import '@fontsource/montserrat/700.css';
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
    images: [{ url: '/category-hotel-technology.webp', width: 1920, height: 1080, alt: 'Connected hotel room representing the HOTELSVENDORS hospitality network' }],
  },
  twitter: {
    card: 'summary_large_image',
    title: 'HOTELSVENDORS | Hospitality Procurement Network',
    description: 'Bring hotel demand together, source suppliers and review procurement opportunities.',
    images: ['/category-hotel-technology.webp'],
  },
};

export default async function RootLayout({children}:{children:React.ReactNode}){
  // The edge proxy overwrites this header from the request path; client input
  // is never trusted for document language or direction.
  const requestHeaders = await headers();
  const locale = requestHeaders.get('x-hv-public-locale') === 'ar' ? 'ar' : 'en';

  return <html lang={locale} dir={locale === 'ar' ? 'rtl' : undefined} data-theme="light"><body><ClerkProvider dynamic localization={{signIn:{start:{title:"Sign in to HOTELSVENDORS",titleCombined:"Sign in to HOTELSVENDORS"}},signUp:{start:{title:"Join HOTELSVENDORS",titleCombined:"Join HOTELSVENDORS"}}}}><LanguageProvider>{children}</LanguageProvider></ClerkProvider></body></html>
}
