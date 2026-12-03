import type { Metadata } from 'next';
import { content } from './content';
import { Locale, locales } from './i18n';

export const siteUrl = 'https://omoney.online';

export const publicPages = ['about', 'services', 'rates', 'faq', 'contact', 'terms', 'privacy'] as const;

export type PublicPage = (typeof publicPages)[number];

export const ogImagePath = (locale: Locale) => `/images/social/omoney-og-${locale}.png`;

const pageMeta: Record<Locale, Record<PublicPage, { title: string; description: string }>> = {
  fa: {
    about: {
      title: 'درباره صرافی اومانی | حواله ارزی برای ایرانیان',
      description:
        'اومانی صرافی و خدمات حواله بین‌المللی برای ایرانیان است: بررسی انسانی هر درخواست، کنترل هویت و پشتیبانی فارسی در مسیرهای عمان، امارات و ترکیه.'
    },
    services: {
      title: 'خدمات صرافی، حواله ارزی و تبدیل ارز | اومانی',
      description:
        'خدمات اومانی: حواله ارزی، خرید و فروش ارز، مشاوره مسیر انتقال، بررسی مدارک و پشتیبانی کسب‌وکارها در مسیرهای منتخب عمان، امارات و ترکیه.'
    },
    rates: {
      title: 'نرخ لحظه‌ای ارز و طلا | قیمت روز دلار، درهم و ریال عمان',
      description:
        'نرخ لحظه‌ای ارز در اومانی: قیمت روز دلار، یورو، درهم امارات، ریال عمان و لیر ترکیه به تومان، همراه با زمان آخرین به‌روزرسانی و منبع نرخ.'
    },
    faq: {
      title: 'سوالات متداول صرافی و حواله ارزی | اومانی',
      description:
        'پاسخ شفاف به پرسش‌های رایج درباره حواله ارزی، مدارک لازم، احراز هویت، زمان پردازش، نرخ نهایی و محدودیت‌های خدمات صرافی اومانی.'
    },
    contact: {
      title: 'تماس با صرافی اومانی | پشتیبانی فارسی',
      description:
        'راه‌های تماس با اومانی: واتساپ، تلگرام، ایمیل و شماره‌های پشتیبانی برای هماهنگی حواله ارزی، بررسی مدارک و پیگیری درخواست.'
    },
    terms: {
      title: 'قوانین و شرایط استفاده | صرافی اومانی',
      description:
        'شرایط استفاده از خدمات حواله ارزی، تبدیل ارز و پشتیبانی اومانی، شامل مسئولیت‌های مشتری، محدودیت خدمات و رویه رسیدگی به درخواست‌ها.'
    },
    privacy: {
      title: 'سیاست حریم خصوصی | صرافی اومانی',
      description:
        'نحوه جمع‌آوری، نگهداری و حفاظت از اطلاعات کاربران در اومانی، شامل داده‌های احراز هویت، سوابق درخواست و مدت نگهداری اطلاعات.'
    }
  },
  en: {
    about: {
      title: 'About OMoney | Iranian Currency Exchange Service',
      description:
        'OMoney is a Persian-speaking currency exchange and international remittance service with human review, identity checks, and corridor support across Oman, the UAE, and Turkey.'
    },
    services: {
      title: 'Currency Exchange, Remittance & FX Advisory | OMoney',
      description:
        'OMoney services: international remittance, currency exchange, transfer route advisory, document review, and business support across selected Oman, UAE, and Turkey corridors.'
    },
    rates: {
      title: 'Live Exchange Rates | OMR, AED, USD and EUR to Iranian Toman',
      description:
        'Live OMoney exchange rates for the Omani Rial, UAE Dirham, US Dollar, Euro, and Turkish Lira against the Iranian Toman, with the last update time and rate source.'
    },
    faq: {
      title: 'Currency Exchange and Remittance FAQ | OMoney',
      description:
        'Clear answers about international remittance, required documents, identity verification, processing time, final exchange rates, and OMoney service limitations.'
    },
    contact: {
      title: 'Contact OMoney | Persian-Speaking Support',
      description:
        'Contact OMoney by WhatsApp, Telegram, email, or phone for remittance coordination, document review, and status updates on your request.'
    },
    terms: {
      title: 'Terms of Use | OMoney Currency Exchange',
      description:
        'Terms covering OMoney remittance and currency exchange services, including customer responsibilities, service limitations, and how requests are handled.'
    },
    privacy: {
      title: 'Privacy Policy | OMoney',
      description:
        'How OMoney collects, stores, and protects customer information, including identity verification data, request records, and retention periods.'
    }
  },
  ar: {
    about: {
      title: 'من نحن | أو ماني للصرافة والتحويلات الدولية',
      description: 'تعرف على أو ماني، خدمات الصرافة والتحويلات المالية الدولية في عُمان، الإمارات، إيران وتركيا.'
    },
    services: {
      title: 'خدمات أو ماني | تحويلات، صرف عملات واستشارات',
      description: 'خدمات التحويلات الدولية، صرف العملات، استشارة مسار التحويل، مراجعة المستندات ودعم الأعمال.'
    },
    rates: {
      title: 'أسعار الصرف والذهب | أو ماني',
      description: 'عرض أسعار العملات الرئيسية، بعض الأصول الرقمية، الذهب والعملات الذهبية عبر أو ماني.'
    },
    faq: {
      title: 'الأسئلة الشائعة | أو ماني',
      description: 'إجابات على الأسئلة المتكررة حول التحويلات، أسعار الصرف، المستندات ومدة المعالجة.'
    },
    contact: {
      title: 'تواصل مع أو ماني | عُمان، تركيا وإيران',
      description: 'طرق التواصل مع أو ماني عبر الهاتف، البريد الإلكتروني، تيليغرام، إنستغرام وخرائط المكاتب.'
    },
    terms: {
      title: 'شروط الاستخدام | أو ماني للصرافة والتحويلات',
      description:
        'شروط استخدام خدمات أو ماني للتحويلات المالية وصرف العملات، بما يشمل مسؤوليات العميل، حدود الخدمة، وإجراءات معالجة الطلبات.'
    },
    privacy: {
      title: 'سياسة الخصوصية | أو ماني للصرافة',
      description:
        'كيفية جمع أو ماني لبيانات العملاء وحفظها وحمايتها، بما يشمل بيانات التحقق من الهوية وسجلات الطلبات ومدة الاحتفاظ بها.'
    }
  }
};

export function localizedPath(locale: Locale, page?: string) {
  return page ? `/${locale}/${page}` : `/${locale}`;
}

/** Canonical SEO copy for a public page, reused by metadata and structured data. */
export function getPageMeta(locale: Locale, page: PublicPage) {
  return pageMeta[locale][page];
}

export function absoluteUrl(path: string) {
  return new URL(path, siteUrl).toString();
}

export function languageAlternates(page?: string) {
  return Object.fromEntries(locales.map((locale) => [locale, absoluteUrl(localizedPath(locale, page))]));
}

function socialImages(locale: Locale, alt: string) {
  const url = absoluteUrl(ogImagePath(locale));
  return {
    openGraph: [
      {
        url,
        width: 1200,
        height: 630,
        alt
      }
    ],
    twitter: [{ url, width: 1200, height: 630, alt }]
  };
}

export function homeMetadata(locale: Locale): Metadata {
  const t = content[locale];
  const images = socialImages(locale, t.meta.title);
  return {
    title: t.meta.title,
    description: t.meta.description,
    alternates: {
      canonical: absoluteUrl(localizedPath(locale)),
      languages: {
        ...languageAlternates(),
        'x-default': absoluteUrl('/fa')
      }
    },
    openGraph: {
      title: t.meta.title,
      description: t.meta.description,
      url: absoluteUrl(localizedPath(locale)),
      siteName: 'OMoney',
      locale: locale === 'fa' ? 'fa_IR' : locale === 'ar' ? 'ar_AE' : 'en_US',
      type: 'website',
      images: images.openGraph
    },
    twitter: {
      card: 'summary_large_image',
      title: t.meta.title,
      description: t.meta.description,
      images: images.twitter
    }
  };
}

export function pageMetadata(locale: Locale, page: PublicPage): Metadata {
  const meta = pageMeta[locale][page];
  const images = socialImages(locale, meta.title);
  return {
    title: meta.title,
    description: meta.description,
    alternates: {
      canonical: absoluteUrl(localizedPath(locale, page)),
      languages: {
        ...languageAlternates(page),
        'x-default': absoluteUrl(localizedPath('fa', page))
      }
    },
    openGraph: {
      title: meta.title,
      description: meta.description,
      url: absoluteUrl(localizedPath(locale, page)),
      siteName: 'OMoney',
      locale: locale === 'fa' ? 'fa_IR' : locale === 'ar' ? 'ar_AE' : 'en_US',
      type: page === 'about' ? 'website' : 'website',
      images: images.openGraph
    },
    twitter: {
      card: 'summary_large_image',
      title: meta.title,
      description: meta.description,
      images: images.twitter
    }
  };
}
