import type { MetadataRoute } from 'next';
import { canonicalUrl, localePath } from '@/lib/seo';
import { SEO_PAGES, SEO_PAGE_KEYS } from '@/lib/seo/seo-pages';

/**
 * Public, indexable routes only.
 *
 * Auth flows, workspaces and the sandbox are deliberately excluded: they sit
 * behind authentication or add nothing to a search index. Editorial routes
 * that have a real, fully translated /ar counterpart are emitted twice with
 * reciprocal hreflang alternates and an English x-default.
 */
const PUBLIC_ROUTES = [
  '/',
  '/platform',
  '/solutions',
  '/solutions/hotels',
  '/solutions/suppliers',
  '/solutions/carriers',
  '/solutions/funders',
  '/catalog',
  '/marketplace',
  '/security-overview',
  '/pricing',
  '/about',
  '/founder',
  '/investors',
  '/contact',
  '/hovin',
  '/eta-connect',
  '/getting-started',
  '/walkthrough',
  '/support',
  '/hotels/join',
  '/suppliers/join',
  '/suppliers/registry',
  '/terms',
  '/privacy',
] as const;

/** Last significant content change per route (W3C Datetime, date precision). */
const LAST_MODIFIED: Record<string, string> = {
  '/': '2026-11-08',
  '/platform': '2026-11-05',
  '/solutions': '2026-11-05',
  '/solutions/hotels': '2026-11-05',
  '/solutions/suppliers': '2026-11-05',
  '/solutions/carriers': '2026-11-05',
  '/solutions/funders': '2026-11-05',
  '/catalog': '2026-11-08',
  '/marketplace': '2026-11-08',
  '/security-overview': '2026-11-05',
  '/pricing': '2026-11-05',
  '/about': '2026-12-18',
  '/founder': '2026-11-07',
  '/investors': '2026-11-08',
  '/contact': '2026-11-05',
  '/hovin': '2026-12-18',
  '/eta-connect': '2026-11-07',
  '/getting-started': '2026-11-05',
  '/walkthrough': '2026-11-05',
  '/support': '2026-11-05',
  '/hotels/join': '2026-11-05',
  '/suppliers/join': '2026-11-05',
  '/suppliers/registry': '2026-11-20',
  '/terms': '2026-11-05',
  '/privacy': '2026-11-05',
};

const SEO_LAST_MODIFIED = '2026-12-18';

function languageAlternates(path: string) {
  return {
    languages: {
      en: canonicalUrl(path),
      ar: canonicalUrl(localePath(path, 'ar')),
      'x-default': canonicalUrl(path),
    },
  };
}

export default function sitemap(): MetadataRoute.Sitemap {
  const staticEntries: MetadataRoute.Sitemap = PUBLIC_ROUTES.map((path) => ({
    url: canonicalUrl(path),
    lastModified: new Date(LAST_MODIFIED[path] ?? '2026-11-05'),
    changeFrequency: 'weekly',
    // Priority reflects value to a qualified enquiry, not potential traffic.
    priority: path === '/' ? 1 : path === '/about' || path === '/investors' ? 0.8 : 0.7,
    alternates: {
      languages: { en: canonicalUrl(path), 'x-default': canonicalUrl(path) },
    },
  }));

  const localizedEntries: MetadataRoute.Sitemap = SEO_PAGE_KEYS.flatMap((key) => {
    const page = SEO_PAGES[key];
    return (['en', 'ar'] as const).map((locale) => ({
      url: canonicalUrl(localePath(page.path, locale)),
      lastModified: new Date(SEO_LAST_MODIFIED),
      changeFrequency: 'weekly' as const,
      priority: 0.8,
      alternates: languageAlternates(page.path),
      images: [canonicalUrl(page[locale].image)],
    }));
  });

  return [...staticEntries, ...localizedEntries];
}
