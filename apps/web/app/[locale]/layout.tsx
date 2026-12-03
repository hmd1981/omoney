import type { Metadata, Viewport } from 'next';
import { Inter, Vazirmatn } from 'next/font/google';
import { notFound } from 'next/navigation';
import { isLocale, localeHtmlLang, type Locale, contentDir } from '../../lib/i18n';
import '../globals.css';

const inter = Inter({
  subsets: ['latin'],
  variable: '--font-inter',
  display: 'swap'
});

const vazirmatn = Vazirmatn({
  subsets: ['arabic'],
  variable: '--font-vazirmatn',
  display: 'swap'
});

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  viewportFit: 'cover'
};

export async function generateMetadata({
  params
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale: raw } = await params;
  if (!isLocale(raw)) return {};
  return {
    metadataBase: new URL('https://omoney.online'),
    title: {
      default: 'OMoney | Iranian Currency Exchange and International Remittance',
      template: '%s'
    },
    description:
      'OMoney provides currency exchange and international remittance for Iranian customers across Oman, the UAE, Turkey, Iran, Europe, Canada, and the USA.',
    openGraph: {
      locale: localeHtmlLang[raw].replace('-', '_')
    }
  };
}

export default async function LocaleLayout({
  children,
  params
}: {
  children: React.ReactNode;
  params: Promise<{ locale: string }>;
}) {
  const { locale: raw } = await params;
  if (!isLocale(raw)) notFound();
  const locale = raw as Locale;

  return (
    <html lang={localeHtmlLang[locale]} dir={contentDir[locale]} className={`${inter.variable} ${vazirmatn.variable}`}>
      <body>{children}</body>
    </html>
  );
}
