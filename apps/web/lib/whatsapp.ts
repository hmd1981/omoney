/**
 * Official OMoney WhatsApp Business short link.
 *
 * This is the single source of truth for the site-wide WhatsApp CTA. It is used
 * directly as a fallback and is also injected at build time (client components
 * inline NEXT_PUBLIC_* values), so it must stay the canonical link.
 */

import type { Locale } from './i18n';

const DEFAULT_WHATSAPP_MESSAGE_URL = 'https://wa.me/message/OGIFRDB7LIAOM1';

export type WhatsAppLocale = Locale;

export function getWhatsAppHref(_locale: WhatsAppLocale = 'fa', _customMessage?: string): string {
  return (
    process.env.NEXT_PUBLIC_WHATSAPP_MESSAGE_URL ??
    process.env.PUBLIC_WHATSAPP_MESSAGE_URL ??
    DEFAULT_WHATSAPP_MESSAGE_URL
  );
}
