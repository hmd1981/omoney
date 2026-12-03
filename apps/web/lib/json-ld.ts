import type { Locale } from './i18n';
import { content } from './content';
import { siteUrl, absoluteUrl, localizedPath } from './seo';

/**
 * Verified public contact channels. These are the same numbers published on the
 * contact page and must stay in sync with it.
 */
export const publicPhones = ['+96877100290', '+905317334478', '+989121133817'] as const;
export const publicEmail = 'info@omoney.online';
export const socialProfiles = ['https://t.me/OmoneyEx', 'https://www.instagram.com/omoney_ex'] as const;

/**
 * FinancialService entity.
 *
 * OMoney operates as a service across supported corridors; it does not publish a
 * publicly staffed branch address. Structured data therefore carries areaServed
 * and verified contact channels only — no PostalAddress and no openingHours,
 * because both would assert a physical office that does not exist.
 */
export function organizationJsonLd(locale: Locale) {
  const brand = content[locale].brand;
  return {
    '@context': 'https://schema.org',
    '@type': 'FinancialService',
    '@id': `${siteUrl}/#organization`,
    name: brand,
    alternateName: ['OMoney', 'اومانی', 'أوماني'],
    url: siteUrl,
    logo: `${siteUrl}/images/omoney-logo.png`,
    image: `${siteUrl}/images/omoney-logo.png`,
    description: content[locale].meta.description,
    email: publicEmail,
    areaServed: [
      { '@type': 'Country', name: 'Oman' },
      { '@type': 'Country', name: 'United Arab Emirates' },
      { '@type': 'Country', name: 'Turkey' },
      { '@type': 'Country', name: 'Iran' }
    ],
    availableLanguage: ['fa', 'en', 'ar'],
    telephone: [...publicPhones],
    sameAs: [...socialProfiles],
    contactPoint: [
      {
        '@type': 'ContactPoint',
        contactType: 'customer support',
        telephone: '+96877100290',
        email: publicEmail,
        availableLanguage: ['fa', 'en', 'ar']
      }
    ]
  };
}

/** WebSite entity, declared once per locale home page. */
export function websiteJsonLd(locale: Locale) {
  return {
    '@context': 'https://schema.org',
    '@type': 'WebSite',
    '@id': `${siteUrl}/#website`,
    url: siteUrl,
    name: 'OMoney',
    alternateName: content[locale].brand,
    inLanguage: locale === 'fa' ? 'fa-IR' : locale === 'ar' ? 'ar-AE' : 'en',
    publisher: { '@id': `${siteUrl}/#organization` }
  };
}

export function webPageJsonLd(options: {
  locale: Locale;
  path: string;
  name: string;
  description: string;
  type?: 'WebPage' | 'ContactPage' | 'FAQPage' | 'AboutPage';
}) {
  const { locale, path, name, description, type = 'WebPage' } = options;
  return {
    '@context': 'https://schema.org',
    '@type': type,
    '@id': `${absoluteUrl(path)}#webpage`,
    url: absoluteUrl(path),
    name,
    description,
    inLanguage: locale === 'fa' ? 'fa-IR' : locale === 'ar' ? 'ar-AE' : 'en',
    isPartOf: { '@id': `${siteUrl}/#website` },
    about: { '@id': `${siteUrl}/#organization` }
  };
}

export type BreadcrumbItem = { name: string; path: string };

export function breadcrumbJsonLd(items: BreadcrumbItem[]) {
  return {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: items.map((item, index) => ({
      '@type': 'ListItem',
      position: index + 1,
      name: item.name,
      item: absoluteUrl(item.path)
    }))
  };
}

/**
 * Article entity for editorial corridor guides. Dates are the real publication
 * and last-reviewed dates of the guide content, not build timestamps.
 */
export function articleJsonLd(options: {
  locale: Locale;
  slug: string;
  headline: string;
  description: string;
  datePublished: string;
  dateModified: string;
}) {
  const { locale, slug, headline, description, datePublished, dateModified } = options;
  const path = localizedPath(locale, slug);
  return {
    '@context': 'https://schema.org',
    '@type': 'Article',
    '@id': `${absoluteUrl(path)}#article`,
    headline,
    description,
    inLanguage: locale === 'fa' ? 'fa-IR' : locale === 'ar' ? 'ar-AE' : 'en',
    datePublished,
    dateModified,
    mainEntityOfPage: { '@id': `${absoluteUrl(path)}#webpage` },
    author: { '@id': `${siteUrl}/#organization` },
    publisher: { '@id': `${siteUrl}/#organization` },
    isPartOf: { '@id': `${siteUrl}/#website` }
  };
}

export function faqPageJsonLd(items: ReadonlyArray<readonly [string, string]>) {
  return {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: items.map(([question, answer]) => ({
      '@type': 'Question',
      name: question,
      acceptedAnswer: {
        '@type': 'Answer',
        text: answer
      }
    }))
  };
}
