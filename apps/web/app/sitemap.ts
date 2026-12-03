import type { MetadataRoute } from 'next';
import { guideSlugs } from '../lib/corridor-guides';
import { absoluteUrl, localizedPath, publicPages } from '../lib/seo';
import { locales } from '../lib/i18n';

/**
 * Content revision dates. These are real publication/review dates for the page
 * content, not the build timestamp — a sitemap that reports "everything changed
 * today" is noise for crawlers.
 */
const contentReviewedOn = new Date('2026-12-03T00:00:00.000Z');
const guidePublishedOn = new Date('2026-06-24T00:00:00.000Z');
const guideReviewedOn = new Date('2026-12-03T00:00:00.000Z');

export default function sitemap(): MetadataRoute.Sitemap {
  return locales.flatMap((locale) => [
    {
      url: absoluteUrl(localizedPath(locale)),
      lastModified: contentReviewedOn,
      changeFrequency: 'daily' as const,
      priority: locale === 'fa' ? 1 : 0.9,
      alternates: {
        languages: {
          ...Object.fromEntries(
            locales.map((alt) => [alt, absoluteUrl(localizedPath(alt))])
          ),
          'x-default': absoluteUrl('/fa')
        }
      }
    },
    ...publicPages.map((page) => ({
      url: absoluteUrl(localizedPath(locale, page)),
      lastModified: page === 'rates' ? new Date() : contentReviewedOn,
      changeFrequency: page === 'rates' ? ('hourly' as const) : ('monthly' as const),
      priority: page === 'rates' ? 0.9 : page === 'contact' ? 0.6 : 0.7,
      alternates: {
        languages: {
          ...Object.fromEntries(
            locales.map((alt) => [alt, absoluteUrl(localizedPath(alt, page))])
          ),
          'x-default': absoluteUrl(localizedPath('fa', page))
        }
      }
    })),
    ...guideSlugs.map((page) => ({
      url: absoluteUrl(localizedPath(locale, page)),
      lastModified: guideReviewedOn > guidePublishedOn ? guideReviewedOn : guidePublishedOn,
      changeFrequency: 'monthly' as const,
      priority: 0.8,
      alternates: {
        languages: {
          ...Object.fromEntries(
            locales.map((alt) => [alt, absoluteUrl(localizedPath(alt, page))])
          ),
          'x-default': absoluteUrl(localizedPath('fa', page))
        }
      }
    }))
  ]);
}
