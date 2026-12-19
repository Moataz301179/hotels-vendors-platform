import type { MetadataRoute } from 'next';
import { CRAWL_DISALLOW_PATHS } from '@/lib/seo/crawl-policy';

/**
 * Crawl policy.
 *
 * Public editorial and catalogue paths stay open. AI *search* crawlers
 * (OAI-SearchBot, Claude-SearchBot, PerplexityBot) are explicitly allowed
 * because they govern AI-search citability; AI *training* crawlers remain
 * allowed so public, non-commercial pages can inform models. Private hotel,
 * supplier, transaction and commercial paths live behind authentication and
 * are disallowed below.
 *
 * The previous blanket `/suppliers/` rule blocked the public supplier hub and
 * its editorial city pages. Private supplier workspaces are named exactly;
 * `/suppliers/registry` and `/suppliers/{city}` stay crawlable.
 */
export default function robots(): MetadataRoute.Robots {
  const rules: MetadataRoute.Robots["rules"] = [
    { userAgent: '*', allow: '/', disallow: [...CRAWL_DISALLOW_PATHS] },
    // Search crawlers must receive the same allow/disallow set as `*`.
    { userAgent: 'Googlebot', allow: '/', disallow: [...CRAWL_DISALLOW_PATHS] },
    { userAgent: 'Bingbot', allow: '/', disallow: [...CRAWL_DISALLOW_PATHS] },
    // AI search and training crawlers get the same private-path boundary.
    { userAgent: 'OAI-SearchBot', allow: '/', disallow: [...CRAWL_DISALLOW_PATHS] },
    { userAgent: 'ChatGPT-User', allow: '/', disallow: [...CRAWL_DISALLOW_PATHS] },
    { userAgent: 'Claude-SearchBot', allow: '/', disallow: [...CRAWL_DISALLOW_PATHS] },
    { userAgent: 'PerplexityBot', allow: '/', disallow: [...CRAWL_DISALLOW_PATHS] },
    { userAgent: 'Google-Extended', allow: '/', disallow: [...CRAWL_DISALLOW_PATHS] },
    { userAgent: 'Applebot-Extended', allow: '/', disallow: [...CRAWL_DISALLOW_PATHS] },
  ];

  return {
    rules,
    sitemap: 'https://www.hotelsvendors.com/sitemap.xml',
    host: 'https://www.hotelsvendors.com',
  };
}
