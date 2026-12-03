import { notFound } from 'next/navigation';
import type { Metadata } from 'next';
import Image from 'next/image';
import Link from 'next/link';
import {
  ArrowRightLeft,
  Banknote,
  Building2,
  ClipboardCheck,
  Clock,
  FileCheck2,
  Globe2,
  Headset,
  ShieldCheck
} from 'lucide-react';
import { SiteShell } from '../../../components/site-shell';
import { MediaBackground } from '../../../components/media-background';
import { RatesCatalog } from '../../../components/rates-catalog';
import { CinematicBackground } from '../../../components/cinematic-background';
import { CorridorGuideContent } from '../../../components/corridor-guide-content';
import { content } from '../../../lib/content';
import {
  corridorGuides,
  guideMeta,
  guideScenes,
  guideSlugs,
  isGuideSlug
} from '../../../lib/corridor-guides';
import { getMediaPlacements } from '../../../lib/media';
import { isLocale, locales, Locale } from '../../../lib/i18n';
import {
  absoluteUrl,
  getPageMeta,
  ogImagePath,
  languageAlternates,
  localizedPath,
  pageMetadata,
  publicPages,
  type PublicPage
} from '../../../lib/seo';
import { JsonLd } from '../../../components/json-ld';
import {
  articleJsonLd,
  breadcrumbJsonLd,
  faqPageJsonLd,
  organizationJsonLd,
  webPageJsonLd
} from '../../../lib/json-ld';
import { getWhatsAppHref } from '../../../lib/whatsapp';

const pages = {
  fa: {
    about: 'درباره اومانی',
    services: 'خدمات ما',
    rates: 'نرخ ارز',
    faq: 'سوالات متداول',
    contact: 'تماس',
    terms: 'قوانین',
    privacy: 'حریم خصوصی',
    'oman-remittance': 'راهنمای حواله عمان',
    'dubai-remittance': 'راهنمای حواله دبی',
    'turkey-remittance': 'راهنمای حواله ترکیه'
  },
  en: {
    about: 'About OMoney',
    services: 'Our services',
    rates: 'Exchange rates',
    faq: 'FAQ',
    contact: 'Contact',
    terms: 'Terms',
    privacy: 'Privacy',
    'oman-remittance': 'Oman remittance guide',
    'dubai-remittance': 'Dubai remittance guide',
    'turkey-remittance': 'Turkey remittance guide'
  },
  ar: {
    about: 'من نحن',
    services: 'خدماتنا',
    rates: 'أسعار الصرف',
    faq: 'الأسئلة الشائعة',
    contact: 'تواصل معنا',
    terms: 'الشروط',
    privacy: 'الخصوصية',
    'oman-remittance': 'دليل تحويلات عُمان',
    'dubai-remittance': 'دليل تحويلات دبي',
    'turkey-remittance': 'دليل تحويلات تركيا'
  }
} as const;

const corePublicPages: PublicPage[] = ['about', 'services', 'rates', 'faq', 'contact', 'terms', 'privacy'];

// Public marketing pages are revalidated in the background so they can be
// cached by the CDN instead of being rendered (and served no-store) on every
// request. 60s keeps published rates close to live without caching private data.
export const revalidate = 60;

export function generateStaticParams() {
  const slugs = [...publicPages, ...guideSlugs] as string[];
  return locales.flatMap((locale) => slugs.map((page) => ({ locale, page })));
}

export async function generateMetadata({
  params
}: {
  params: Promise<{ locale: string; page: string }>;
}): Promise<Metadata> {
  const { locale: raw, page } = await params;
  if (!isLocale(raw)) return {};
  const locale = raw;

  if (isGuideSlug(page)) {
    const meta = guideMeta[locale][page];
    const imageUrl = absoluteUrl(ogImagePath(locale));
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
        type: 'article',
        images: [{ url: imageUrl, width: 1200, height: 630, alt: meta.title }]
      },
      twitter: {
        card: 'summary_large_image',
        title: meta.title,
        description: meta.description,
        images: [{ url: imageUrl, width: 1200, height: 630, alt: meta.title }]
      }
    };
  }

  if (corePublicPages.includes(page as PublicPage)) {
    return pageMetadata(locale, page as PublicPage);
  }

  return {};
}

const services = {
  fa: [
    ['حواله بین‌المللی', 'هماهنگی انتقال وجه در مسیرهای منتخب عمان، امارات، ترکیه و مقاصد بین‌المللی با بررسی انسانی، احراز هویت و پیگیری مرحله‌به‌مرحله.'],
    ['تبدیل ارز', 'ارائه نرخ‌های به‌روز برای ارزهای اصلی و اجرای تبدیل پس از تأیید تیم مالی، با تمرکز بر شفافیت، امنیت و دقت عملیاتی.'],
    ['مشاوره مسیر انتقال', 'بررسی مبدأ، مقصد، ارز، مبلغ و زمان‌بندی برای پیشنهاد مسیر مناسب حواله یا تبدیل ارز متناسب با نیاز هر مشتری.'],
    ['بررسی مدارک و پشتیبانی', 'راهنمایی درباره مدارک هویتی، رسید پرداخت، اطلاعات گیرنده و الزامات انطباق پیش از پردازش درخواست.'],
    ['خدمات کسب‌وکار و مشاوره ارزی', 'پشتیبانی اولیه برای نیازهای ارزی کسب‌وکارها، پرداخت‌های تجاری، ثبت شرکت و برنامه‌ریزی مسیرهای مالی منطقه‌ای.']
  ],
  en: [
    ['International remittance', 'Human-reviewed money transfers across selected Oman, UAE, Turkey, and international corridors with identity checks and clear operational tracking.'],
    ['Currency exchange', 'Up-to-date rates for major currencies, with final execution confirmed by the finance team for transparency, security, and operational accuracy.'],
    ['Transfer route advisory', 'Guidance based on origin, destination, currency, amount, and timing so each client can choose the right remittance or exchange route.'],
    ['Document review and support', 'Support with identity documents, payment receipts, beneficiary details, and compliance requirements before a request is processed.'],
    ['Business FX and advisory', 'Initial support for business currency needs, commercial payments, company setup, and regional financial corridor planning.']
  ],
  ar: [
    ['تحويلات دولية', 'تحويلات مالية عبر مسارات عُمان والإمارات وتركيا والمقاصد الدولية مع مراجعة بشرية وتحقق من الهوية ومتابعة واضحة.'],
    ['صرف العملات', 'أسعار محدثة للعملات الرئيسية مع تأكيد التنفيذ النهائي من فريق المالية بشفافية وأمان.'],
    ['استشارة مسار التحويل', 'توجيه حسب بلد الإرسال والاستلام والعملة والمبلغ والتوقيت لاختيار المسار الأنسب.'],
    ['مراجعة المستندات والدعم', 'مساعدة في مستندات الهوية وإيصالات الدفع وبيانات المستفيد ومتطلبات الامتثال.'],
    ['خدمات الأعمال والاستشارات', 'دعم أولي لاحتياجات العملات للأعمال والمدفوعات التجارية وتأسيس الشركات.']
  ]
} as const;

const servicePage = {
  fa: {
    kicker: 'خدمات نهادی صرافی و حواله',
    title: 'خدمات اومانی برای حواله، تبدیل ارز و مسیرهای مالی بین‌المللی',
    copy:
      'از صرافی در مسقط و صرافی در دبی تا حواله ترکیه و مسیرهای جهانی، خدمات اومانی برای مشتریانی طراحی شده که به شفافیت، پشتیبانی انسانی و اجرای حرفه‌ای نیاز دارند.',
    ctaPrimary: 'ثبت درخواست خدمات',
    ctaSecondary: 'مشاوره در واتساپ',
    proof: ['KYC / AML', 'پشتیبانی انسانی', 'نرخ‌های به‌روز', 'مسقط · دبی · استانبول'],
    processTitle: 'فرآیند خدمات چگونه پیش می‌رود؟',
    processCopy:
      'هر درخواست ابتدا از نظر مسیر، مدارک، نرخ و زمان‌بندی بررسی می‌شود؛ سپس تیم عملیاتی وضعیت را مرحله‌به‌مرحله با مشتری هماهنگ می‌کند.',
    steps: ['مشاوره مسیر', 'بررسی مدارک و نرخ', 'ثبت رسید و اطلاعات گیرنده', 'پردازش و اعلام نتیجه'],
    trustTitle: 'برای چه کسانی مناسب است؟',
    trustCopy:
      'مشتریان شخصی، خانواده‌ها، کسب‌وکارها و افرادی که به انتقال پول بین‌المللی با پاسخگویی واقعی و فرآیند شفاف نیاز دارند.',
    finalCtaTitle: 'قبل از انتخاب مسیر انتقال، با کارشناس اومانی صحبت کنید',
    finalCtaCopy:
      'تیم پشتیبانی مسیر مناسب، مدارک مورد نیاز و زمان تقریبی پردازش را پیش از ثبت درخواست بررسی می‌کند.'
  },
  en: {
    kicker: 'Institutional exchange and remittance services',
    title: 'OMoney services for remittance, currency exchange, and international financial corridors',
    copy:
      'From exchange in Muscat and Dubai to Turkey remittance and global transfer routes, OMoney is built for clients who need clarity, human support, and professional execution.',
    ctaPrimary: 'Start a service request',
    ctaSecondary: 'Talk on WhatsApp',
    proof: ['KYC / AML', 'Human support', 'Updated rates', 'Muscat · Dubai · Istanbul'],
    processTitle: 'How the service flow works',
    processCopy:
      'Each request is reviewed for corridor, documentation, rate, and timing before the operations team coordinates the next steps with the client.',
    steps: ['Route consultation', 'Document and rate review', 'Receipt and beneficiary details', 'Processing and confirmation'],
    trustTitle: 'Who it is designed for',
    trustCopy:
      'Individuals, families, businesses, and clients who need international money transfer with real accountability and a transparent process.',
    finalCtaTitle: 'Speak with an OMoney specialist before choosing a route',
    finalCtaCopy:
      'Our support team can review the right corridor, required documents, and expected processing time before you submit a request.'
  },
  ar: {
    kicker: 'خدمات صرافة وتحويلات مؤسسية',
    title: 'خدمات أوماني للتحويلات وصرف العملات والمسارات المالية الدولية',
    copy:
      'من الصرافة في مسقط ودبي إلى تحويلات تركيا والمسارات العالمية، صُممت خدمات أوماني للعملاء الذين يحتاجون إلى وضوح ودعم بشري وتنفيذ احترافي.',
    ctaPrimary: 'تسجيل طلب خدمة',
    ctaSecondary: 'استشارة عبر واتساب',
    proof: ['KYC / AML', 'دعم بشري', 'أسعار محدثة', 'مسقط · دبي · إسطنبول'],
    processTitle: 'كيف تسير عملية الخدمة؟',
    processCopy:
      'تتم مراجعة كل طلب من حيث المسار والمستندات والسعر والتوقيت قبل أن ينسق فريق العمليات الخطوات التالية مع العميل.',
    steps: ['استشارة المسار', 'مراجعة المستندات والسعر', 'إيصال الدفع وبيانات المستفيد', 'المعالجة والتأكيد'],
    trustTitle: 'لمن صُممت هذه الخدمات؟',
    trustCopy:
      'الأفراد والعائلات والشركات الذين يحتاجون إلى تحويلات دولية بمسؤولية حقيقية وعملية واضحة.',
    finalCtaTitle: 'تحدث مع مختص أوماني قبل اختيار المسار',
    finalCtaCopy:
      'يراجع فريق الدعم المسار المناسب والمستندات المطلوبة والمدة المتوقعة قبل تسجيل الطلب.'
  }
} as const;

const serviceIcons = [Globe2, ArrowRightLeft, Headset, FileCheck2, Building2] as const;

const aboutPage = {
  fa: {
    kicker: 'درباره اومانی',
    title: 'یک برند مالی منطقه‌ای برای صرافی، حواله و انتقال پول بین‌المللی',
    copy:
      'اومانی با تمرکز بر مسیرهای مالی عمان، امارات، ترکیه، ایران و بازارهای جهانی، خدمات صرافی و حواله را با استانداردی حرفه‌ای، شفاف و انسانی ارائه می‌کند.',
    trustTitle: 'اعتماد در اومانی یعنی فرآیند روشن، پاسخگویی واقعی و اجرای دقیق',
    trustCopy:
      'هر درخواست پیش از پردازش از نظر مسیر، نرخ، مدارک، هویت و وضعیت پرداخت بررسی می‌شود تا مشتری با اطمینان مسیر مناسب انتقال یا تبدیل ارز را انتخاب کند.',
    stats: [
      ['+۵۰ سال', 'پشتوانه تجربه در پول و مبادلات'],
      ['۳ مسیر اصلی', 'مسقط، دبی و استانبول'],
      ['KYC / AML', 'کنترل هویت و انطباق'],
      ['پشتیبانی انسانی', 'فارسی و انگلیسی']
    ],
    principles: [
      ['شفافیت عملیاتی', 'وضعیت درخواست، مدارک و رسیدها در فرآیندی قابل پیگیری مدیریت می‌شود.'],
      ['امنیت و انطباق', 'کنترل‌های هویتی و بررسی‌های ضدتقلب برای کاهش ریسک و حفاظت از مشتریان انجام می‌شود.'],
      ['حضور منطقه‌ای', 'مسیرهای عمان، امارات، ترکیه و مقاصد منتخب بین‌المللی با شناخت عملیاتی پشتیبانی می‌شوند.'],
      ['پشتیبانی واقعی', 'مشتری با کارشناس انسانی صحبت می‌کند؛ نه با یک فرآیند مبهم یا کاملاً خودکار.']
    ],
    body: [
      'اومانی با پشتوانه بیش از نیم قرن تجربه در حوزه پول، ارز و مبادلات بین‌المللی، ارائه‌دهنده خدمات تخصصی صرافی، حواله و تبادل ارز برای مشتریان در عمان، امارات، ترکیه و ایران است. خدمات ما با پوشش فعال در مسیرهای مالی منطقه‌ای، از جمله صرافی در مسقط، صرافی در دبی و صرافی در استانبول، به‌صورت حرفه‌ای و هماهنگ ارائه می‌شود.',
      'ما با تکیه بر تجربه عملی، شناخت دقیق بازارهای مالی منطقه و حضور در مهم‌ترین مسیرهای تبادل ارزی، خدمات حواله بین‌المللی، تبدیل ارز، پرداخت‌های تجاری و مشاوره مالی را با رویکردی شفاف، امن و مسئولانه ارائه می‌کنیم. امکان انجام مبادلات حضوری، تحویل ارز نقدی، واریز به حساب، انتقال بین‌المللی وجه و هماهنگی تحویل در مقاصد مختلف، متناسب با نیاز هر مشتری بررسی و اجرا می‌شود.',
      'اومانی تلاش می‌کند فرآیند انتقال و تبدیل ارز را برای مشتریان ایرانی و بین‌المللی ساده، مطمئن و قابل اعتماد کند. از حواله عمان و حواله ترکیه تا تبادلات مالی میان امارات، اروپا، کانادا و سایر مقاصد جهانی، تمامی مراحل با دقت عملیاتی، امنیت اطلاعات و همراهی انسانی مدیریت می‌شود.',
      'هدف ما این است که هر درخواست، از مشاوره اولیه تا اجرای نهایی، با استانداردی حرفه‌ای و مبتنی بر اعتماد پیش برود؛ به‌گونه‌ای که مشتریان بتوانند با اطمینان، مناسب‌ترین مسیر انتقال یا تبدیل ارز خود را انتخاب کنند و از خدمات یک مجموعه معتبر صرافی در عمان و منطقه بهره‌مند شوند.'
    ],
    contactTitle: 'ارتباط مستقیم با اومانی',
    contactCopy: 'برای بررسی مسیر انتقال، مدارک مورد نیاز یا زمان تقریبی پردازش، با تیم پشتیبانی اومانی در تماس باشید.',
    officesTitle: 'مسیرهای عملیاتی',
    offices: [
      ['مسیر عمان', 'مسقط · مسیر حواله عمان'],
      ['دفتر ترکیه', 'استانبول · مسیر ترکیه و اروپا']
    ]
  },
  en: {
    kicker: 'About OMoney',
    title: 'A regional financial brand for exchange, remittance, and international money transfer',
    copy:
      'OMoney supports financial corridors across Oman, the UAE, Turkey, Iran, and selected global markets with a professional, transparent, and human-led service model.',
    trustTitle: 'At OMoney, trust means a clear process, real accountability, and precise execution',
    trustCopy:
      'Every request is reviewed for corridor, rate, documentation, identity, and payment status before processing, so clients can choose the right transfer or exchange route with confidence.',
    stats: [
      ['50+ years', 'Experience in money and exchange'],
      ['3 core corridors', 'Muscat, Dubai, and Istanbul'],
      ['KYC / AML', 'Identity and compliance controls'],
      ['Human support', 'Persian and English']
    ],
    principles: [
      ['Operational clarity', 'Requests, documents, and receipts are handled through a traceable process.'],
      ['Security and compliance', 'Identity checks and fraud controls help reduce risk and protect clients.'],
      ['Regional presence', 'Oman, UAE, Turkey, and selected international routes are supported with operational knowledge.'],
      ['Real support', 'Clients speak with a human specialist, not an opaque or fully automated process.']
    ],
    body: [
      'OMoney draws on more than half a century of experience in money, currency, and international exchange, providing specialized exchange, remittance, and currency services for clients in Oman, the UAE, Turkey, and Iran. We deliver services across active regional financial routes, including exchange operations in Muscat, Dubai, and Istanbul.',
      'With practical market experience and knowledge of key currency corridors, we provide international remittance, currency exchange, commercial payments, and financial advisory services with a transparent, secure, and responsible approach. In-person transactions, cash currency delivery, account transfers, international fund transfers, and coordinated delivery are reviewed according to each client’s needs.',
      'OMoney works to make currency transfer and exchange simple, reliable, and trustworthy for Iranian and international clients. From Oman and Turkey remittance routes to financial exchanges involving the UAE, Europe, Canada, and other global destinations, each stage is managed with operational precision, information security, and human support.',
      'Our goal is for every request, from initial consultation to final execution, to meet a professional standard built on trust, so clients can confidently choose the most suitable transfer or exchange route with a trusted exchange group in Oman and across the region.'
    ],
    contactTitle: 'Direct contact with OMoney',
    contactCopy: 'Speak with our support team about transfer corridors, required documents, and expected processing times.',
    officesTitle: 'Operating corridors',
    offices: [
      ['Oman corridor', 'Muscat · Oman remittance corridor'],
      ['Turkey office', 'Istanbul · Turkey and Europe corridor']
    ]
  },
  ar: {
    kicker: 'من نحن',
    title: 'علامة مالية إقليمية للصرافة والتحويلات الدولية',
    copy:
      'تدعم أوماني المسارات المالية في عُمان والإمارات وتركيا وإيران والأسواق العالمية بخدمة مهنية وشفافة وبقيادة بشرية.',
    trustTitle: 'الثقة في أوماني تعني عملية واضحة ومسؤولية حقيقية وتنفيذ دقيق',
    trustCopy:
      'تتم مراجعة كل طلب من حيث المسار والسعر والمستندات والهوية وحالة الدفع قبل المعالجة، ليختار العميل مسار التحويل أو الصرف بثقة.',
    stats: [
      ['+50 عاماً', 'خبرة في الأموال والصرافة'],
      ['3 مسارات رئيسية', 'مسقط ودبي وإسطنبول'],
      ['KYC / AML', 'تحقق من الهوية والامتثال'],
      ['دعم بشري', 'الفارسية والعربية والإنجليزية']
    ],
    principles: [
      ['وضوح تشغيلي', 'تُدار الطلبات والمستندات والإيصالات ضمن عملية قابلة للمتابعة.'],
      ['أمان وامتثال', 'فحوصات الهوية ومكافحة الاحتيال لتقليل المخاطر وحماية العملاء.'],
      ['حضور إقليمي', 'دعم مسارات عُمان والإمارات وتركيا والمقاصد الدولية المختارة.'],
      ['دعم حقيقي', 'يتحدث العميل مع مختص بشري وليس عملية مبهمة أو آلية بالكامل.']
    ],
    body: [
      'تستند أوماني إلى أكثر من نصف قرن من الخبرة في الأموال والصرافة والمعاملات الدولية، وتقدم خدمات متخصصة للعملاء في عُمان والإمارات وتركيا وإيران. يقع المقر في مسقط، وتُقدَّم الخدمات عبر مسارات مالية نشطة تشمل مسقط ودبي وإسطنبول.',
      'بفضل المعرفة العملية بأسواق المنطقة، نقدم التحويلات الدولية وصرف العملات والمدفوعات التجارية والاستشارات المالية بأسلوب شفاف وآمن ومسؤول. تُراجع المعاملات الحضورية وتسليم النقد والتحويلات إلى الحسابات وفق احتياج كل عميل.',
      'تعمل أوماني على جعل التحويل وصرف العملات بسيطاً وموثوقاً للعملاء الإيرانيين والدوليين. من تحويلات عُمان وتركيا إلى المسارات التي تشمل الإمارات وأوروبا وكندا، تُدار كل مرحلة بدقة وأمان ودعم بشري.',
      'هدفنا أن يلبي كل طلب، من الاستشارة الأولى حتى التنفيذ النهائي، معياراً مهنياً قائماً على الثقة، ليختار العميل المسار الأنسب بثقة من علامة صرافة معتمدة في عُمان والمنطقة.'
    ],
    contactTitle: 'تواصل مباشر مع أوماني',
    contactCopy: 'تواصل مع فريق الدعم بخصوص مسار التحويل والمستندات المطلوبة والمدة المتوقعة.',
    officesTitle: 'المسارات التشغيلية',
    offices: [
      ['مسار عُمان', 'مسقط · مسار تحويلات عُمان'],
      ['مكتب تركيا', 'إسطنبول · مسار تركيا وأوروبا']
    ]
  }
} as const;

const contactPage = {
  fa: {
    kicker: 'تماس با اومانی',
    title: 'پشتیبانی انسانی برای حواله، صرافی و مشاوره مسیر انتقال',
    copy:
      'تیم اومانی از مسقط، استانبول و کانال‌های ارتباطی بین‌المللی پاسخگوی سوالات شما درباره حواله، تبدیل ارز، مدارک و زمان پردازش است.',
    introTitle: 'چگونه با اومانی ارتباط بگیرید؟',
    introBody: [
      'اومانی یک خدمات صرافی و حواله بین‌المللی است که مسیر مسقط و مسیرهای منطقه‌ای را پوشش می‌دهد. مشتریان می‌توانند پیش از ثبت درخواست، درباره مسیر انتقال، نرخ تقریبی، مدارک مورد نیاز و زمان پردازش با کارشناسان ما صحبت کنند. برخلاف سامانه‌های کاملاً خودکار، هر درخواست توسط تیم عملیاتی بررسی می‌شود.',
      'برای سوالات فوری و هماهنگی روزانه، واتساپ و تماس تلفنی سریع‌ترین راه‌های ارتباطی هستند. برای ارسال مدارک یا پیگیری رسمی، ایمیل و ثبت درخواست در پلتفرم نیز در دسترس است. لطفاً اطلاعات حساس را فقط از طریق کانال‌های رسمی اومانی به اشتراک بگذارید.',
      'ساعات پاسخگویی تیم پشتیبانی شنبه تا پنج‌شنبه، ۹:۰۰ تا ۱۸:۰۰ به وقت مسقط (GST) است. درخواست‌های ثبت‌شده خارج از این بازه در اولین روز کاری بررسی می‌شوند.'
    ],
    hoursLabel: 'ساعات پاسخگویی',
    hoursDetail: 'شنبه تا پنج‌شنبه · ۹:۰۰ – ۱۸:۰۰ (GST)',
    prepareTitle: 'قبل از تماس، این موارد را آماده کنید',
    prepareItems: [
      'کشور مبدأ و مقصد انتقال',
      'ارز و مبلغ تقریبی',
      'نوع خدمات (حواله، تبدیل ارز یا مشاوره)',
      'مدارک هویتی در دسترس (در صورت آماده بودن)'
    ],
    responseTitle: 'زمان پاسخ و پیگیری',
    responseCopy:
      'پیام‌های واتساپ و تماس‌های تلفنی در ساعات اداری معمولاً در همان روز پاسخ داده می‌شوند. درخواست‌های ثبت‌شده در پلتفرم پس از بررسی اولیه، وضعیت مرحله‌به‌مرحله دریافت می‌کنند.',
    officesTitle: 'مسیرها و پوشش خدمات',
    offices: [
      ['مسیر عمان', 'مسقط · مسیر حواله عمان'],
      ['دفتر ترکیه', 'استانبول · مسیر ترکیه و اروپا']
    ]
  },
  en: {
    kicker: 'Contact OMoney',
    title: 'Human support for remittance, exchange, and transfer route advisory',
    copy:
      'The OMoney team in Muscat and Istanbul responds to questions about remittance, currency exchange, documents, and processing times through official channels.',
    introTitle: 'How to reach OMoney',
    introBody: [
      'OMoney is an exchange and international remittance service headquartered in Muscat. Clients can speak with our specialists before submitting a request about transfer corridors, indicative rates, required documents, and expected processing time. Unlike fully automated systems, every request is reviewed by the operations team.',
      'For urgent questions and day-to-day coordination, WhatsApp and phone are the fastest contact routes. Email and platform requests are also available for formal follow-up and document sharing. Please share sensitive information only through official OMoney channels.',
      'Support hours are Saturday to Thursday, 9:00–18:00 Muscat time (GST). Requests received outside these hours are reviewed on the next business day.'
    ],
    hoursLabel: 'Support hours',
    hoursDetail: 'Sat–Thu · 9:00 – 18:00 (GST)',
    prepareTitle: 'Before you contact us, prepare',
    prepareItems: [
      'Origin and destination country',
      'Currency and approximate amount',
      'Service type (remittance, exchange, or advisory)',
      'Identity documents if available'
    ],
    responseTitle: 'Response time and follow-up',
    responseCopy:
      'WhatsApp messages and phone calls during business hours are usually answered the same day. Platform requests receive stage-by-stage status updates after initial review.',
    officesTitle: 'Corridors and coverage',
    offices: [
      ['Oman corridor', 'Muscat · Oman remittance corridor'],
      ['Turkey office', 'Istanbul · Turkey and Europe corridor']
    ]
  },
  ar: {
    kicker: 'تواصل مع أوماني',
    title: 'دعم بشري للتحويلات والصرافة واستشارة مسار التحويل',
    copy:
      'يرد فريق أوماني من مسقط وإسطنبول على أسئلتكم حول التحويلات وصرف العملات والمستندات ومدة المعالجة عبر القنوات الرسمية.',
    introTitle: 'كيف تتواصل مع أوماني؟',
    introBody: [
      'أوماني خدمة صرافة وتحويلات دولية يقع مقرها في مسقط. يمكن للعملاء التحدث مع مختصينا قبل تسجيل الطلب بشأن مسار التحويل والسعر التقريبي والمستندات المطلوبة والمدة المتوقعة. بخلاف الأنظمة الآلية بالكامل، تتم مراجعة كل طلب من قبل فريق العمليات.',
      'للأسئلة العاجلة والتنسيق اليومي، واتساب والهاتف هما أسرع وسائل التواصل. البريد الإلكتروني وتسجيل الطلب على المنصة متاحان أيضاً للمتابعة الرسمية. يرجى مشاركة المعلومات الحساسة فقط عبر قنوات أوماني الرسمية.',
      'ساعات الدعم من السبت إلى الخميس، 9:00–18:00 بتوقيت مسقط (GST). تُراجع الطلبات المستلمة خارج هذه الأوقات في أول يوم عمل.'
    ],
    hoursLabel: 'ساعات الدعم',
    hoursDetail: 'السبت–الخميس · 9:00 – 18:00 GST',
    prepareTitle: 'قبل التواصل، جهّز',
    prepareItems: [
      'بلد الإرسال والاستلام',
      'العملة والمبلغ التقريبي',
      'نوع الخدمة (تحويل، صرف أو استشارة)',
      'مستندات الهوية إن توفرت'
    ],
    responseTitle: 'وقت الرد والمتابعة',
    responseCopy:
      'تُرد رسائل واتساب والمكالمات خلال ساعات العمل عادة في نفس اليوم. تتلقى الطلبات المسجلة على المنصة تحديثات مرحلية بعد المراجعة الأولية.',
    officesTitle: 'المسارات والتغطية',
    offices: [
      ['مسار عُمان', 'مسقط · مسار تحويلات عُمان'],
      ['مكتب تركيا', 'إسطنبول · مسار تركيا وأوروبا']
    ]
  }
} as const;

const ratesGuide = {
  fa: {
    marketTitle: 'نرخ‌های بازار و نرخ نهایی خدمات',
    marketBody: [
      'نرخ‌های نمایش‌داده‌شده در این صفحه بازتاب شرایط بازار ارز، طلا و دارایی‌های دیجیتال منتخب است و به‌صورت دوره‌ای به‌روزرسانی می‌شود. این نرخ‌ها برای آشنایی اولیه و مقایسه بازار طراحی شده‌اند.',
      'نرخ نهایی حواله یا تبدیل ارز در اومانی پس از بررسی مبلغ، مسیر، زمان اجرا، نقدشوندگی و تأیید تیم مالی تعیین می‌شود. بنابراین ممکن است نرخ اجرای خدمات با نرخ مرجع بازار در صفحه متفاوت باشد.',
      'برای مبالغ بالا یا مسیرهای خاص، تیم مالی می‌تواند نرخ اختصاصی و زمان اجرای دقیق‌تری ارائه کند. پیش از هر تراکنش، نرخ قطعی و شرایط پردازش توسط پشتیبانی اعلام می‌شود.'
    ],
    goldTitle: 'طلا، سکه و دارایی‌های دیجیتال',
    goldBody: [
      'بخش طلا و سکه قیمت‌های مرجع بازار داخلی را نشان می‌دهد و برای مشتریانی که به دنبال اطلاع از روند قیمت هستند مفید است. خرید و فروش طلا و سکه تابع شرایط بازار و قوانین محلی است.',
      'ارزهای دیجیتال منتخب در این صفحه صرفاً برای اطلاع‌رسانی بازار نمایش داده می‌شوند. اومانی یک سرویس حواله و صرافی سنتی است و تمرکز اصلی آن بر انتقال پول واقعی و تبدیل ارز در مسیرهای بین‌المللی است.'
    ],
    corridorTitle: 'مسیرهای اصلی و نرخ حواله',
    corridorBody: [
      'مسیرهای پرتقاضای اومانی شامل عمان، امارات، ترکیه، ایران و مقاصد منتخب بین‌المللی است. نرخ هر مسیر به عوامل مختلفی مانند هزینه اجرا، زمان تحویل و شرایط انطباق بستگی دارد.',
      'اگر مسیر مورد نظر شما در سایت فهرست نشده، با پشتیبانی تماس بگیرید. بسیاری از مسیرها پس از بررسی عملیاتی قابل انجام هستند. برای مشاوره قبل از ثبت درخواست، صفحه سوالات متداول و تماس با ما را ببینید.'
    ]
  },
  en: {
    marketTitle: 'Market rates vs final service rates',
    marketBody: [
      'Rates shown on this page reflect market conditions for currencies, gold, and selected digital assets and are updated periodically. They are designed for initial market awareness and comparison.',
      'Final remittance or exchange execution rates at OMoney are confirmed after review of amount, corridor, timing, liquidity, and finance team approval. Service execution rates may therefore differ from reference market rates on this page.',
      'For high amounts or special corridors, the finance team can provide a dedicated rate and clearer execution timing. Final rates and processing conditions are confirmed by support before each transaction.'
    ],
    goldTitle: 'Gold, coins, and digital assets',
    goldBody: [
      'The gold and coin section shows reference domestic market prices useful for clients tracking price trends. Gold and coin transactions depend on market conditions and local regulations.',
      'Selected digital assets on this page are shown for market information only. OMoney is a traditional remittance and exchange service focused on real money transfer and currency conversion across international corridors.'
    ],
    corridorTitle: 'Primary corridors and remittance rates',
    corridorBody: [
      'High-demand OMoney corridors include Oman, the UAE, Turkey, Iran, and selected international destinations. Each corridor rate depends on execution cost, delivery timing, and compliance conditions.',
      'If your corridor is not listed on the site, contact support. Many routes are available after operational review. For pre-request advisory, see our FAQ and contact pages.'
    ]
  },
  ar: {
    marketTitle: 'أسعار السوق والأسعار النهائية للخدمة',
    marketBody: [
      'تعكس الأسعار المعروضة في هذه الصفحة ظروف السوق للعملات والذهب وبعض الأصول الرقمية ويتم تحديثها دورياً. وهي للتعرف الأولي على السوق والمقارنة.',
      'يتم تأكيد أسعار التحويل أو الصرف النهائية في أوماني بعد مراجعة المبلغ والمسار والتوقيت والسيولة وموافقة فريق المالية. لذلك قد تختلف أسعار تنفيذ الخدمة عن أسعار السوق المرجعية في الصفحة.',
      'للمبالغ الكبيرة أو المسارات الخاصة، يمكن لفريق المالية تقديم سعر مخصص وتوقيت تنفيذ أوضح. يتم تأكيد السعر النهائي وشروط المعالجة من الدعم قبل كل عملية.'
    ],
    goldTitle: 'الذهب والعملات الذهبية والأصول الرقمية',
    goldBody: [
      'يعرض قسم الذهب والعملات الذهبية أسعار السوق المحلية المرجعية لمتابعة اتجاهات الأسعار. تعتمد معاملات الذهب والعملات على ظروف السوق واللوائح المحلية.',
      'تُعرض الأصول الرقمية المختارة في هذه الصفحة للإعلام عن السوق فقط. أوماني خدمة تحويلات وصرافة تقليدية تركز على تحويل الأموال الفعلي وصرف العملات عبر مسارات دولية.'
    ],
    corridorTitle: 'المسارات الرئيسية وأسعار التحويل',
    corridorBody: [
      'تشمل مسارات أوماني عالية الطلب عُمان والإمارات وتركيا وإيران ومقاصد دولية مختارة. يعتمد سعر كل مسار على تكلفة التنفيذ وتوقيت التسليم وشروط الامتثال.',
      'إذا لم يكن مسارك مدرجاً على الموقع، تواصل مع الدعم. العديد من المسارات متاحة بعد المراجعة التشغيلية. للاستشارة قبل الطلب، راجع صفحات الأسئلة الشائعة والتواصل.'
    ]
  }
} as const;

const faqPage = {
  fa: {
    kicker: 'پرسش‌های متداول',
    title: 'پاسخ‌های شفاف درباره خدمات اومانی، نرخ ارز و حواله بین‌المللی',
    copy:
      'در این بخش، مهم‌ترین سوالات مشتریان درباره مسیرهای انتقال، نرخ نهایی، مدارک، امنیت، KYC/AML و پشتیبانی انسانی پاسخ داده شده است.',
    introTitle: 'قبل از ثبت درخواست چه چیزهایی باید بدانید؟',
    introCopy:
      'اومانی تلاش می‌کند تصمیم‌گیری برای حواله و تبدیل ارز ساده‌تر، شفاف‌تر و قابل اعتمادتر باشد. پاسخ‌های زیر برای آشنایی اولیه است؛ جزئیات نهایی هر درخواست پس از بررسی مسیر و مدارک اعلام می‌شود.',
    groups: [
      {
        title: 'نرخ ارز و تبدیل ارز',
        items: [
          ['نرخ‌های سایت قطعی هستند؟', 'نرخ‌های نمایش‌داده‌شده نرخ‌های مرجع و به‌روز بازار هستند. نرخ نهایی حواله یا تبدیل ارز پس از بررسی مبلغ، مسیر، زمان اجرا و تأیید تیم مالی قطعی می‌شود.'],
          ['چرا نرخ خرید و فروش متفاوت است؟', 'در خدمات صرافی، نرخ خرید و فروش با توجه به شرایط بازار، هزینه اجرا، نقدشوندگی و ریسک عملیاتی متفاوت است. اومانی تلاش می‌کند این اختلاف شفاف و قابل توضیح باشد.'],
          ['آیا برای مبالغ بالا نرخ جداگانه اعلام می‌شود؟', 'بله. برای مبالغ بالا یا مسیرهای خاص، تیم مالی می‌تواند نرخ اختصاصی و زمان اجرای دقیق‌تری ارائه کند.']
        ]
      },
      {
        title: 'حواله و مسیرهای بین‌المللی',
        items: [
          ['اومانی چه مسیرهایی را پشتیبانی می‌کند؟', 'مسیرهای اصلی شامل عمان، امارات، ترکیه، ایران و برخی مقاصد منتخب بین‌المللی است. امکان انجام هر مسیر به مبلغ، مدارک، مقصد و شرایط عملیاتی بستگی دارد.'],
          ['مدت زمان انجام حواله چقدر است؟', 'زمان پردازش بر اساس مسیر، مبلغ، تکمیل مدارک و وضعیت پرداخت متفاوت است. پس از بررسی اولیه، زمان تقریبی توسط پشتیبانی اعلام می‌شود.'],
          ['آیا امکان تحویل نقدی یا واریز به حساب وجود دارد؟', 'بسته به کشور مقصد، قوانین محلی و شرایط مسیر، امکان واریز به حساب، تحویل هماهنگ‌شده یا روش‌های دیگر بررسی می‌شود.']
        ]
      },
      {
        title: 'مدارک، امنیت و انطباق',
        items: [
          ['چرا احراز هویت لازم است؟', 'احراز هویت برای حفاظت از مشتری، جلوگیری از سوءاستفاده مالی و رعایت الزامات KYC/AML انجام می‌شود. این فرآیند بخشی از استاندارد حرفه‌ای خدمات مالی است.'],
          ['چه مدارکی لازم است؟', 'معمولاً مدارک هویتی معتبر، اطلاعات فرستنده و گیرنده، رسید پرداخت و جزئیات مسیر مورد نیاز است. مدارک دقیق پس از انتخاب مسیر اعلام می‌شود.'],
          ['اطلاعات من امن است؟', 'اومانی اطلاعات مشتریان را فقط برای بررسی و پردازش درخواست استفاده می‌کند و دسترسی به اطلاعات حساس محدود به تیم مجاز عملیاتی است.']
        ]
      },
      {
        title: 'پشتیبانی و پیگیری',
        items: [
          ['چطور وضعیت درخواست را پیگیری کنم؟', 'پس از ثبت درخواست، وضعیت مراحل توسط تیم پشتیبانی قابل پیگیری است. برای موارد فوری، واتساپ سریع‌ترین مسیر ارتباطی است.'],
          ['آیا قبل از ثبت درخواست می‌توانم مشاوره بگیرم؟', 'بله. قبل از ثبت درخواست می‌توانید مسیر، مدارک، زمان تقریبی و شرایط نرخ را با کارشناس اومانی بررسی کنید.'],
          ['اگر مسیر مورد نظر من در سایت نبود چه کنم؟', 'با پشتیبانی تماس بگیرید. برخی مسیرها پس از بررسی عملیاتی و انطباق قابل انجام هستند، حتی اگر در صفحه عمومی سایت فهرست نشده باشند.']
        ]
      }
    ],
    ctaTitle: 'پاسخ دقیق‌تر می‌خواهید؟ با کارشناس اومانی صحبت کنید',
    ctaCopy:
      'برای بررسی مسیر، مدارک و نرخ مناسب درخواست خود، پشتیبانی انسانی اومانی در واتساپ پاسخگو است.'
  },
  en: {
    kicker: 'Frequently asked questions',
    title: 'Clear answers about OMoney services, exchange rates, and international remittance',
    copy:
      'This page answers the most common questions about transfer corridors, final rates, documents, security, KYC/AML, and human support.',
    introTitle: 'What should you know before submitting a request?',
    introCopy:
      'OMoney is designed to make remittance and currency exchange more transparent and reliable. These answers provide general guidance; final details are confirmed after reviewing the corridor and documentation.',
    groups: [
      {
        title: 'Exchange rates and currency conversion',
        items: [
          ['Are the rates on the website final?', 'Displayed rates are live market references. The final remittance or exchange rate is confirmed after reviewing the amount, corridor, timing, and finance-team approval.'],
          ['Why are buy and sell rates different?', 'Exchange services use separate buy and sell rates based on market conditions, execution cost, liquidity, and operational risk. OMoney aims to keep this difference transparent.'],
          ['Can large amounts receive a custom rate?', 'Yes. For larger amounts or specific corridors, the finance team may provide a tailored rate and clearer execution timeline.']
        ]
      },
      {
        title: 'Remittance and international corridors',
        items: [
          ['Which corridors does OMoney support?', 'Core corridors include Oman, the UAE, Turkey, Iran, and selected international destinations. Availability depends on amount, documentation, destination, and operational conditions.'],
          ['How long does a transfer take?', 'Processing time depends on corridor, amount, document completion, and payment status. Our support team provides an estimated timeline after initial review.'],
          ['Can funds be delivered in cash or deposited to an account?', 'Depending on destination, local rules, and corridor conditions, account deposit, coordinated cash delivery, or other routes may be reviewed.']
        ]
      },
      {
        title: 'Documents, security, and compliance',
        items: [
          ['Why is identity verification required?', 'Identity verification protects clients, helps prevent financial misuse, and supports KYC/AML requirements. It is part of professional financial-service standards.'],
          ['What documents are required?', 'Usually valid identity documents, sender and beneficiary details, payment receipt, and corridor information are required. Exact requirements are confirmed after route selection.'],
          ['Is my information secure?', 'OMoney uses client information only to review and process requests, with sensitive information limited to authorized operations staff.']
        ]
      },
      {
        title: 'Support and tracking',
        items: [
          ['How can I track my request?', 'After submission, the support team can provide status updates. For urgent cases, WhatsApp is the fastest contact channel.'],
          ['Can I speak with someone before submitting a request?', 'Yes. You can discuss route, documents, timing, and rate conditions with an OMoney specialist before submitting.'],
          ['What if my desired corridor is not listed?', 'Contact support. Some corridors may be possible after operational and compliance review, even if they are not listed publicly.']
        ]
      }
    ],
    ctaTitle: 'Need a more specific answer? Speak with an OMoney specialist',
    ctaCopy:
      'For corridor, document, and rate guidance specific to your request, OMoney human support is available on WhatsApp.'
  },
  ar: {
    kicker: 'الأسئلة الشائعة',
    title: 'إجابات واضحة حول خدمات أوماني وأسعار الصرف والتحويلات الدولية',
    copy:
      'تجيب هذه الصفحة عن أكثر الأسئلة شيوعاً حول مسارات التحويل، الأسعار النهائية، المستندات، الأمان، KYC/AML والدعم البشري.',
    introTitle: 'ماذا يجب أن تعرف قبل تسجيل الطلب؟',
    introCopy:
      'صُممت أوماني لجعل التحويل وصرف العملات أكثر وضوحاً وموثوقية. هذه الإجابات إرشادية عامة؛ التفاصيل النهائية تُؤكد بعد مراجعة المسار والمستندات.',
    groups: [
      {
        title: 'أسعار الصرف وتحويل العملات',
        items: [
          ['هل الأسعار المعروضة نهائية؟', 'الأسعار المعروضة مرجعية للسوق. يتم تأكيد السعر النهائي بعد مراجعة المبلغ والمسار والتوقيت وموافقة فريق المالية.'],
          ['لماذا يختلف سعر الشراء عن البيع؟', 'تعتمد فروقات الشراء والبيع على ظروف السوق وتكلفة التنفيذ والسيولة والمخاطر التشغيلية.'],
          ['هل تتوفر أسعار خاصة للمبالغ الكبيرة؟', 'نعم. قد يقدم فريق المالية سعراً مخصصاً وجدولاً أوضح للمبالغ الكبيرة أو المسارات الخاصة.']
        ]
      },
      {
        title: 'التحويلات والمسارات الدولية',
        items: [
          ['ما المسارات التي تدعمها أوماني؟', 'تشمل المسارات الرئيسية عُمان والإمارات وتركيا وإيران وبعض الوجهات الدولية المختارة.'],
          ['كم يستغرق التحويل؟', 'يعتمد الوقت على المسار والمبلغ واكتمال المستندات وحالة الدفع. يُعلن وقت تقديري بعد المراجعة الأولية.'],
          ['هل يمكن التسليم نقداً أو الإيداع في حساب؟', 'بحسب الوجهة والقوانين المحلية وظروف المسار، قد يتم النظر في الإيداع أو التسليم المنسق.']
        ]
      },
      {
        title: 'المستندات والأمان والامتثال',
        items: [
          ['لماذا يلزم التحقق من الهوية؟', 'لحماية العملاء ومنع إساءة الاستخدام المالي والوفاء بمتطلبات KYC/AML.'],
          ['ما المستندات المطلوبة؟', 'عادة مستندات هوية صالحة وبيانات المرسل والمستفيد وإيصال الدفع ومعلومات المسار.'],
          ['هل معلوماتي آمنة؟', 'تُستخدم المعلومات فقط لمراجعة الطلب ومعالجته، مع تقييد الوصول على فريق العمليات المخول.']
        ]
      },
      {
        title: 'الدعم والمتابعة',
        items: [
          ['كيف أتابع طلبي؟', 'بعد التسجيل يمكن لفريق الدعم إبلاغك بالحالة. للحالات العاجلة، واتساب هو الأسرع.'],
          ['هل يمكنني الاستشارة قبل التسجيل؟', 'نعم. يمكنك مناقشة المسار والمستندات والتوقيت والسعر مع مختص أوماني مسبقاً.'],
          ['ماذا إذا لم يكن مساري مدرجاً؟', 'تواصل مع الدعم. قد يكون بعض المسارات ممكناً بعد المراجعة التشغيلية والامتثال.']
        ]
      }
    ],
    ctaTitle: 'تحتاج إجابة أدق؟ تحدث مع مختص أوماني',
    ctaCopy: 'للإرشاد حول المسار والمستندات والسعر المناسب لطلبك، يتوفر دعم أوماني البشري عبر واتساب.'
  }
} as const;

const legalPage = {
  fa: {
    terms: {
      kicker: 'قوانین و شرایط استفاده',
      title: 'قوانین استفاده از خدمات اومانی',
      copy:
        'استفاده از خدمات اومانی به معنای پذیرش شرایط زیر است. این قوانین برای شفافیت، امنیت، انطباق و حفاظت از مشتریان در خدمات صرافی و حواله بین‌المللی تنظیم شده‌اند.',
      sections: [
        ['ماهیت خدمات', 'اومانی خدمات صرافی، تبدیل ارز، حواله و هماهنگی انتقال وجه را در مسیرهای منتخب ارائه می‌کند. امکان انجام هر درخواست به بررسی مسیر، مدارک، مقصد، مبلغ، قوانین محلی و ظرفیت عملیاتی وابسته است.'],
        ['نرخ‌ها و اجرای نهایی', 'نرخ‌های نمایش‌داده‌شده در سایت مرجع بازار هستند و ممکن است تا زمان اجرای نهایی تغییر کنند. نرخ قطعی پس از بررسی تیم مالی، مبلغ، مسیر انتقال و زمان اجرا اعلام می‌شود.'],
        ['احراز هویت و مدارک', 'کاربر متعهد است اطلاعات و مدارک معتبر، کامل و صحیح ارائه کند. اومانی می‌تواند برای رعایت الزامات KYC/AML، پیشگیری از تقلب و حفاظت از مشتریان، مدارک تکمیلی درخواست کند.'],
        ['محدودیت و رد درخواست', 'اومانی حق دارد هر درخواست را در صورت ناقص بودن مدارک، مغایرت اطلاعات، ریسک عملیاتی، ملاحظات قانونی یا عدم امکان اجرای مسیر، متوقف یا رد کند.'],
        ['مسئولیت کاربر', 'کاربر مسئول صحت اطلاعات فرستنده، گیرنده، مبلغ، مقصد و رسید پرداخت است. هرگونه تأخیر یا خطای ناشی از اطلاعات نادرست یا مدارک ناقص بر عهده کاربر خواهد بود.'],
        ['زمان پردازش', 'زمان‌های اعلام‌شده تقریبی هستند و ممکن است به دلیل بررسی مدارک، وضعیت بانک‌ها، محدودیت‌های مقصد، تعطیلات رسمی، شرایط بازار یا کنترل‌های انطباق تغییر کنند.'],
        ['کارمزدها و هزینه‌ها', 'کارمزد، اختلاف نرخ خرید و فروش، هزینه انتقال و هزینه‌های احتمالی مقصد پیش از اجرا تا حد امکان شفاف اعلام می‌شود. هزینه نهایی ممکن است بسته به مسیر و شرایط اجرا متفاوت باشد.'],
        ['عدم ارائه مشاوره حقوقی یا سرمایه‌گذاری', 'اطلاعات سایت و پشتیبانی اومانی برای راهنمایی عملیاتی است و نباید به‌عنوان مشاوره حقوقی، مالیاتی، سرمایه‌گذاری یا تضمین سود تلقی شود.'],
        ['به‌روزرسانی قوانین', 'اومانی می‌تواند این شرایط را متناسب با تغییرات عملیاتی، قانونی یا امنیتی به‌روزرسانی کند. نسخه منتشرشده در سایت، مرجع آخرین شرایط استفاده است.']
      ],
      notice: 'در صورت ابهام درباره هر بند، پیش از ثبت درخواست با پشتیبانی اومانی تماس بگیرید.'
    },
    privacy: {
      kicker: 'حریم خصوصی',
      title: 'سیاست حفظ حریم خصوصی اومانی',
      copy:
        'اومانی برای ارائه خدمات امن و قابل پیگیری، بخشی از اطلاعات مشتریان را دریافت و پردازش می‌کند. این سیاست توضیح می‌دهد چه اطلاعاتی جمع‌آوری می‌شود و چگونه از آن محافظت می‌کنیم.',
      sections: [
        ['اطلاعاتی که دریافت می‌کنیم', 'ممکن است اطلاعات هویتی، اطلاعات تماس، مشخصات فرستنده و گیرنده، اطلاعات مسیر انتقال، رسید پرداخت، مدارک لازم برای KYC/AML و سوابق ارتباط با پشتیبانی دریافت شود.'],
        ['هدف استفاده از اطلاعات', 'اطلاعات برای بررسی درخواست، احراز هویت، کنترل انطباق، جلوگیری از تقلب، پردازش حواله یا تبدیل ارز، پاسخگویی پشتیبانی و نگهداری سوابق عملیاتی استفاده می‌شود.'],
        ['حفاظت از داده‌ها', 'دسترسی به اطلاعات حساس محدود به افراد مجاز عملیاتی است. اومانی از روش‌های متعارف امنیتی برای کاهش ریسک دسترسی غیرمجاز، افشا یا سوءاستفاده از اطلاعات استفاده می‌کند.'],
        ['اشتراک‌گذاری اطلاعات', 'اطلاعات فقط در حد لازم برای اجرای خدمت، بررسی انطباق، همکاری با ارائه‌دهندگان عملیاتی، بانک‌ها، شرکای انتقال یا در صورت الزام قانونی به اشتراک گذاشته می‌شود.'],
        ['نگهداری سوابق', 'سوابق مربوط به درخواست‌ها، مدارک و تراکنش‌ها ممکن است برای رعایت الزامات قانونی، حسابداری، انطباق و پیگیری عملیاتی برای مدت لازم نگهداری شود.'],
        ['حقوق کاربر', 'کاربر می‌تواند درباره اطلاعات ثبت‌شده، اصلاح داده‌های نادرست یا وضعیت مدارک خود از پشتیبانی اومانی راهنمایی بخواهد. برخی اطلاعات به دلیل الزامات قانونی قابل حذف فوری نیستند.'],
        ['کوکی‌ها و داده‌های فنی', 'سایت ممکن است برای عملکرد صحیح، امنیت، احراز نشست کاربری و بهبود تجربه کاربری از داده‌های فنی و کوکی‌های ضروری استفاده کند.'],
        ['ارتباط امن با پشتیبانی', 'کاربران باید از ارسال اطلاعات حساس در کانال‌های عمومی خودداری کنند و فقط از مسیرهای رسمی اعلام‌شده در سایت برای ارتباط با اومانی استفاده کنند.'],
        ['تغییرات سیاست حریم خصوصی', 'این سیاست ممکن است متناسب با تغییرات خدمات، الزامات قانونی یا استانداردهای امنیتی به‌روزرسانی شود. نسخه منتشرشده در سایت، مرجع آخرین سیاست حریم خصوصی است.']
      ],
      notice: 'برای هرگونه پرسش درباره اطلاعات شخصی یا مدارک، با پشتیبانی رسمی اومانی تماس بگیرید.'
    }
  },
  en: {
    terms: {
      kicker: 'Terms and conditions',
      title: 'Terms of use for OMoney services',
      copy:
        'By using OMoney services, clients agree to the terms below. These terms support transparency, security, compliance, and client protection in exchange and international remittance services.',
      sections: [
        ['Nature of services', 'OMoney provides exchange, currency conversion, remittance, and transfer coordination across selected corridors. Each request depends on corridor review, documentation, destination, amount, local rules, and operational capacity.'],
        ['Rates and final execution', 'Rates shown on the website are market references and may change before final execution. The final rate is confirmed after finance-team review, transfer amount, corridor, and timing.'],
        ['Identity verification and documents', 'Clients must provide accurate, complete, and valid information. OMoney may request additional documents for KYC/AML, fraud prevention, and client protection.'],
        ['Request limitation or rejection', 'OMoney may pause or reject a request if documents are incomplete, information does not match, operational risk is high, legal concerns exist, or the route cannot be executed.'],
        ['Client responsibility', 'Clients are responsible for the accuracy of sender, beneficiary, amount, destination, and payment receipt information. Delays or errors caused by incorrect data or incomplete documents are the client’s responsibility.'],
        ['Processing time', 'Processing times are estimates and may change due to document review, bank status, destination restrictions, holidays, market conditions, or compliance checks.'],
        ['Fees and costs', 'Fees, buy/sell spreads, transfer costs, and possible destination charges are disclosed as clearly as possible before execution. Final cost may vary depending on corridor and execution conditions.'],
        ['No legal or investment advice', 'Website and support information is operational guidance only and should not be treated as legal, tax, investment, or profit-guarantee advice.'],
        ['Updates to terms', 'OMoney may update these terms in response to operational, legal, or security changes. The version published on the website is the latest applicable version.']
      ],
      notice: 'If any term is unclear, contact OMoney support before submitting a request.'
    },
    privacy: {
      kicker: 'Privacy policy',
      title: 'OMoney privacy policy',
      copy:
        'To provide secure and traceable services, OMoney collects and processes certain client information. This policy explains what we collect and how we protect it.',
      sections: [
        ['Information we collect', 'We may collect identity details, contact information, sender and beneficiary details, transfer route information, payment receipts, KYC/AML documents, and support communication records.'],
        ['How information is used', 'Information is used to review requests, verify identity, perform compliance checks, prevent fraud, process remittance or exchange services, respond to support needs, and maintain operational records.'],
        ['Data protection', 'Access to sensitive information is limited to authorized operations staff. OMoney uses reasonable security practices to reduce unauthorized access, disclosure, or misuse risk.'],
        ['Information sharing', 'Information is shared only as necessary to execute services, perform compliance checks, work with operational providers, banks, transfer partners, or comply with legal requirements.'],
        ['Record retention', 'Request, document, and transaction records may be retained for legal, accounting, compliance, and operational follow-up purposes for as long as necessary.'],
        ['Client rights', 'Clients may contact OMoney support for guidance about recorded information, correction of inaccurate data, or document status. Some information may not be immediately deletable due to legal requirements.'],
        ['Cookies and technical data', 'The website may use essential technical data and cookies for functionality, security, session management, and user-experience improvement.'],
        ['Secure support communication', 'Clients should avoid sharing sensitive information through public channels and use only the official contact routes listed on the website.'],
        ['Changes to this policy', 'This policy may be updated as services, legal requirements, or security standards change. The version published on the website is the latest privacy policy.']
      ],
      notice: 'For questions about personal information or documents, contact official OMoney support.'
    }
  },
  ar: {
    terms: {
      kicker: 'الشروط والأحكام',
      title: 'شروط استخدام خدمات أوماني',
      copy:
        'باستخدام خدمات أوماني، يوافق العميل على الشروط التالية التي تدعم الشفافية والأمان والامتثال وحماية العملاء.',
      sections: [
        ['طبيعة الخدمات', 'تقدم أوماني خدمات الصرافة وصرف العملات والتحويلات عبر مسارات مختارة. يعتمد قبول كل طلب على المراجعة والمستندات والوجهة والمبلغ والقوانين المحلية.'],
        ['الأسعار والتنفيذ النهائي', 'الأسعار المعروضة مرجعية وقد تتغير قبل التنفيذ. يُؤكد السعر النهائي بعد مراجعة فريق المالية.'],
        ['التحقق من الهوية', 'يجب على العميل تقديم معلومات ومدارك صحيحة. قد تطلب أوماني مستندات إضافية لـ KYC/AML.'],
        ['رفض أو تعليق الطلب', 'يجوز لأوماني رفض أو تعليق الطلب عند نقص المستندات أو مخاطر تشغيلية أو قيود قانونية.'],
        ['مسؤولية العميل', 'العميل مسؤول عن دقة بيانات المرسل والمستفيد والمبلغ والوجهة وإيصال الدفع.'],
        ['مدة المعالجة', 'المدد المعلنة تقديرية وقد تتأثر بمراجعة المستندات أو البنوك أو الامتثال.'],
        ['الرسوم والتكاليف', 'تُوضح الرسوم قدر الإمكان قبل التنفيذ وقد تختلف حسب المسار.'],
        ['لا مشورة قانونية أو استثمارية', 'المعلومات إرشاد تشغيلي وليست مشورة قانونية أو ضريبية أو استثمارية.'],
        ['تحديث الشروط', 'قد تُحدَّث هذه الشروط. النسخة المنشورة على الموقع هي المرجع الأحدث.']
      ],
      notice: 'إذا كان أي بند غير واضح، تواصل مع دعم أوماني قبل تسجيل الطلب.'
    },
    privacy: {
      kicker: 'سياسة الخصوصية',
      title: 'سياسة خصوصية أوماني',
      copy:
        'لتقديم خدمات آمنة وقابلة للمتابعة، تجمع أوماني بعض بيانات العملاء وتعالجها. توضح هذه السياسة ما نجمعه وكيف نحميه.',
      sections: [
        ['المعلومات التي نجمعها', 'قد نجمع بيانات الهوية والتواصل والمرسل والمستفيد ومسار التحويل وإيصالات الدفع ومستندات KYC/AML وسجل الدعم.'],
        ['كيفية استخدام المعلومات', 'للمراجعة والتحقق والامتثال ومنع الاحتيال ومعالجة التحويل أو الصرف والدعم والسجلات التشغيلية.'],
        ['حماية البيانات', 'يقتصر الوصول على موظفي العمليات المخولين مع ممارسات أمنية معقولة.'],
        ['مشاركة المعلومات', 'تتم المشاركة فقط بالقدر اللازم للتنفيذ والامتثال أو المتطلبات القانونية.'],
        ['الاحتفاظ بالسجلات', 'قد تُحفظ السجلات للامتثال والمحاسبة والمتابعة التشغيلية.'],
        ['حقوق العميل', 'يمكن للعميل طلب إرشاد حول بياناته أو تصحيحها عبر الدعم الرسمي.'],
        ['ملفات تعريف الارتباط', 'قد يستخدم الموقع بيانات تقنية وكوكيز ضرورية للأمان والأداء.'],
        ['التواصل الآمن', 'يُفضَّل استخدام قنوات التواصل الرسمية وتجنب مشاركة بيانات حساسة علناً.'],
        ['تحديث السياسة', 'قد تُحدَّث هذه السياسة. النسخة المنشورة على الموقع هي الأحدث.']
      ],
      notice: 'لأي سؤال حول البيانات الشخصية أو المستندات، تواصل مع دعم أوماني الرسمي.'
    }
  }
} as const;

const contactItems = {
  fa: [
    ['عمان', '+968 7710 0290'],
    ['ترکیه', '+90 531 733 4478'],
    ['ایران', '+98 912 113 3817']
  ],
  en: [
    ['Oman', '+968 7710 0290'],
    ['Turkey', '+90 531 733 4478'],
    ['Iran', '+98 912 113 3817']
  ],
  ar: [
    ['عُمان', '+968 7710 0290'],
    ['تركيا', '+90 531 733 4478'],
    ['إيران', '+98 912 113 3817']
  ]
} as const;

export default async function StaticPage({
  params
}: {
  params: Promise<{ locale: keyof typeof pages; page: keyof typeof pages.fa }>;
}) {
  const { locale, page } = await params;
  const title = pages[locale]?.[page];
  if (!title || !content[locale]) notFound();
  const media = await getMediaPlacements();
  const heroMedia = page === 'about'
    ? media.ABOUT_HERO
    : page === 'contact'
      ? media.CONTACT_HERO
      : undefined;
  const rtl = locale !== 'en';
  const fa = locale === 'fa';
  const serviceCopy = servicePage[locale];
  const whatsappHref = getWhatsAppHref(locale);

  const guide = isGuideSlug(page);
  const meta = guide ? guideMeta[locale][page] : getPageMeta(locale, page as PublicPage);
  const homeLabel = locale === 'fa' ? 'اومانی' : locale === 'ar' ? 'أوماني' : 'OMoney';
  const breadcrumbs = breadcrumbJsonLd([
    { name: homeLabel, path: localizedPath(locale) },
    { name: title, path: localizedPath(locale, page) }
  ]);
  const pageType =
    page === 'contact' ? 'ContactPage' : page === 'about' ? 'AboutPage' : 'WebPage';
  const faqItems = faqPage[locale].groups.flatMap((group) =>
    group.items.map(([question, answer]) => [question, answer] as [string, string])
  );

  return (
    <SiteShell locale={locale}>
      <JsonLd data={organizationJsonLd(locale)} />
      <JsonLd
        data={webPageJsonLd({
          locale,
          path: localizedPath(locale, page),
          name: meta.title,
          description: meta.description,
          type: pageType
        })}
      />
      <JsonLd data={breadcrumbs} />
      {page === 'faq' ? <JsonLd data={faqPageJsonLd(faqItems)} /> : null}
      {guide ? (
        <JsonLd
          data={articleJsonLd({
            locale,
            slug: page,
            headline: corridorGuides[page as keyof typeof corridorGuides][locale].title,
            description: meta.description,
            datePublished: '2026-06-24',
            dateModified: '2026-12-03'
          })}
        />
      ) : null}

      <nav aria-label={locale === 'fa' ? 'مسیر صفحه' : locale === 'ar' ? 'مسار الصفحة' : 'Breadcrumb'} className="mx-auto max-w-7xl px-4 pt-4 md:px-6">
        <ol className="flex flex-wrap items-center gap-2 text-xs text-[#47525f]">
          <li>
            <Link href={localizedPath(locale)} className="hover:text-[#101e30]">
              {homeLabel}
            </Link>
          </li>
          <li aria-hidden="true">/</li>
          <li aria-current="page" className="font-semibold text-[#101e30]">
            {title}
          </li>
        </ol>
      </nav>
      {page === 'services' ? (
        <section className="hero-premium min-h-[620px]">
          <CinematicBackground variant="hero" scene="global" priority />
          <div className="relative z-10 mx-auto grid max-w-7xl gap-10 px-4 py-16 md:px-6 lg:grid-cols-[1.1fr_0.9fr] lg:items-center lg:py-20">
            <div>
              <p className="eyebrow text-[#dec58d]">{serviceCopy.kicker}</p>
              <h1 className="mt-5 max-w-4xl text-4xl font-semibold leading-[1.15] text-white md:text-6xl">
                {serviceCopy.title}
              </h1>
              <p className="mt-6 max-w-2xl text-base leading-8 text-white/72 md:text-lg">{serviceCopy.copy}</p>
              <div className="mt-8 flex flex-col gap-3 sm:flex-row">
                <Link href={`/${locale}/register`} className="btn-primary">
                  {serviceCopy.ctaPrimary}
                </Link>
                <a href={whatsappHref} className="btn-ghost">
                  {serviceCopy.ctaSecondary}
                </a>
              </div>
            </div>
            <div className="hero-side-panel surface-glass rounded-2xl border-white/20 bg-white/10 p-5 shadow-[0_28px_80px_rgba(0,0,0,0.28)]">
              <div className="hero-side-panel__trust rounded-xl border border-white/10 bg-[#06101d]/80 p-5">
                <ShieldCheck className="text-[#dec58d]" />
                <h2 className="mt-4 text-2xl font-semibold">{serviceCopy.trustTitle}</h2>
                <p className="mt-4 leading-8">{serviceCopy.trustCopy}</p>
              </div>
              <div className="mt-4 grid grid-cols-2 gap-3">
                {serviceCopy.proof.map((item) => (
                  <div key={item} className="rounded-xl border border-[rgba(16,30,48,0.1)] bg-white/75 px-4 py-3 text-sm text-[#5f6b78]">
                    {item}
                  </div>
                ))}
              </div>
            </div>
          </div>
        </section>
      ) : page === 'about' ? (
        <section className="hero-premium min-h-[620px]">
          <CinematicBackground variant="hero" scene="muscat" priority />
          <div className="relative z-10 mx-auto grid max-w-7xl gap-10 px-4 py-16 md:px-6 lg:grid-cols-[1.05fr_0.95fr] lg:items-center lg:py-20">
            <div>
              <p className="eyebrow text-[#dec58d]">{aboutPage[locale].kicker}</p>
              <h1 className="mt-5 max-w-4xl text-4xl font-semibold leading-[1.15] text-white md:text-6xl">
                {aboutPage[locale].title}
              </h1>
              <p className="mt-6 max-w-2xl text-base leading-8 text-white/72 md:text-lg">{aboutPage[locale].copy}</p>
            </div>
            <div className="hero-side-panel surface-glass rounded-2xl border-white/20 bg-white/10 p-5 shadow-[0_28px_80px_rgba(0,0,0,0.28)]">
              <div className="hero-side-panel__trust rounded-xl border border-white/10 bg-[#06101d]/80 p-5">
                <ShieldCheck className="text-[#dec58d]" />
                <h2 className="mt-4 text-2xl font-semibold">{aboutPage[locale].trustTitle}</h2>
                <p className="mt-4 leading-8">{aboutPage[locale].trustCopy}</p>
              </div>
              <div className="mt-4 grid grid-cols-2 gap-3">
                {aboutPage[locale].stats.map(([value, label]) => (
                  <div key={value} className="rounded-xl border border-[rgba(16,30,48,0.1)] bg-white/75 px-4 py-3">
                    <p className="hero-side-panel__stat-value text-lg font-semibold">{value}</p>
                    <p className="hero-side-panel__stat-label mt-1 text-xs leading-5">{label}</p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </section>
      ) : page === 'faq' ? (
        <section className="hero-premium min-h-[560px]">
          <CinematicBackground variant="hero" scene="global" priority />
          <div className="relative z-10 mx-auto grid max-w-7xl gap-10 px-4 py-16 md:px-6 lg:grid-cols-[1.05fr_0.95fr] lg:items-center lg:py-20">
            <div>
              <p className="eyebrow text-[#dec58d]">{faqPage[locale].kicker}</p>
              <h1 className="mt-5 max-w-4xl text-4xl font-semibold leading-[1.15] text-white md:text-6xl">
                {faqPage[locale].title}
              </h1>
              <p className="mt-6 max-w-2xl text-base leading-8 text-white/72 md:text-lg">{faqPage[locale].copy}</p>
              <div className="mt-8 flex flex-wrap gap-3">
                {['KYC / AML', fa ? 'نرخ نهایی با تأیید مالی' : 'Final rates confirmed by finance', fa ? 'پشتیبانی انسانی' : 'Human support'].map((item) => (
                  <span key={item} className="rounded-full border border-white/12 bg-white/8 px-4 py-2 text-sm text-white/78">
                    {item}
                  </span>
                ))}
              </div>
            </div>
            <div className="hero-side-panel surface-glass rounded-2xl border-white/20 bg-white/10 p-5 shadow-[0_28px_80px_rgba(0,0,0,0.28)]">
              <div className="hero-side-panel__trust rounded-xl border border-white/10 bg-[#06101d]/80 p-5">
                <Headset className="text-[#dec58d]" />
                <h2 className="mt-4 text-2xl font-semibold">{faqPage[locale].introTitle}</h2>
                <p className="mt-4 leading-8">{faqPage[locale].introCopy}</p>
              </div>
            </div>
          </div>
        </section>
      ) : page === 'terms' || page === 'privacy' ? (
        <section className="hero-premium min-h-[520px]">
          <CinematicBackground variant={page === 'terms' ? 'footer' : 'hero'} scene="global" priority />
          <div className="relative z-10 mx-auto max-w-7xl px-4 py-16 md:px-6 lg:py-20">
            <div className="max-w-4xl">
              <p className="eyebrow text-[#dec58d]">{legalPage[locale][page].kicker}</p>
              <h1 className="mt-5 text-4xl font-semibold leading-[1.15] text-white md:text-6xl">
                {legalPage[locale][page].title}
              </h1>
              <p className="mt-6 max-w-3xl text-base leading-8 text-white/72 md:text-lg">{legalPage[locale][page].copy}</p>
              <div className="mt-8 flex flex-wrap gap-3">
                {['KYC / AML', fa ? 'شفافیت عملیاتی' : 'Operational transparency', fa ? 'حفاظت از مشتری' : 'Client protection'].map((item) => (
                  <span key={item} className="rounded-full border border-white/12 bg-white/8 px-4 py-2 text-sm text-white/78">
                    {item}
                  </span>
                ))}
              </div>
            </div>
          </div>
        </section>
      ) : isGuideSlug(page) ? (
        <section className="hero-premium min-h-[520px]">
          <CinematicBackground variant="hero" scene={guideScenes[page]} priority />
          <div className="relative z-10 mx-auto max-w-7xl px-4 py-16 md:px-6 lg:py-20">
            <div className="max-w-4xl">
              <p className="eyebrow text-[#dec58d]">{corridorGuides[page][locale].kicker}</p>
              <h1 className="mt-5 text-4xl font-semibold leading-[1.15] text-white md:text-6xl">
                {corridorGuides[page][locale].title}
              </h1>
              <p className="mt-6 max-w-3xl text-base leading-8 text-white/72 md:text-lg">
                {corridorGuides[page][locale].copy}
              </p>
            </div>
          </div>
        </section>
      ) : page === 'contact' ? (
        <section className="hero-premium min-h-[520px]">
          <CinematicBackground variant="hero" scene="global" priority />
          <div className="relative z-10 mx-auto max-w-7xl px-4 py-16 md:px-6 lg:py-20">
            <div className="max-w-4xl">
              <p className="eyebrow text-[#dec58d]">{contactPage[locale].kicker}</p>
              <h1 className="mt-5 text-4xl font-semibold leading-[1.15] text-white md:text-6xl">
                {contactPage[locale].title}
              </h1>
              <p className="mt-6 max-w-3xl text-base leading-8 text-white/72 md:text-lg">{contactPage[locale].copy}</p>
              <div className="mt-8 flex flex-wrap gap-3">
                <a href={whatsappHref} className="btn-primary">
                  <Headset size={18} />
                  WhatsApp
                </a>
                <a href="mailto:info@omoney.online" className="btn-ghost">
                  info@omoney.online
                </a>
              </div>
            </div>
          </div>
        </section>
      ) : page === 'rates' ? (
        <section className="hero-premium min-h-[480px]">
          <CinematicBackground variant="hero" scene="global" priority />
          <div className="relative z-10 mx-auto max-w-7xl px-4 py-16 md:px-6 lg:py-20">
            <div className="max-w-4xl">
              <p className="eyebrow text-[#dec58d]">
                {fa ? 'نرخ ارز و بازار' : locale === 'ar' ? 'أسعار الصرف والسوق' : 'Rates and markets'}
              </p>
              <h1 className="mt-5 text-4xl font-semibold leading-[1.15] text-white md:text-6xl">{title}</h1>
              <p className="mt-6 max-w-3xl text-base leading-8 text-white/72 md:text-lg">
                {fa
                  ? 'نرخ‌های زنده ارزهای اصلی، طلا و سکه و دارایی‌های دیجیتال منتخب. نرخ نهایی حواله و تبدیل ارز پس از تأیید تیم مالی قطعی می‌شود.'
                  : locale === 'ar'
                    ? 'أسعار مباشرة للعملات الرئيسية والذهب وبعض الأصول الرقمية. يُؤكد السعر النهائي للتحويل والصرف بعد موافقة فريق المالية.'
                    : 'Live major currency, gold, coin, and selected digital asset rates. Final remittance and exchange rates are confirmed by the finance team.'}
              </p>
            </div>
          </div>
        </section>
      ) : (
        <section className="relative isolate overflow-hidden bg-[#0b1624] px-4 py-14 text-white md:px-6">
          <MediaBackground media={heroMedia} eager />
          <div className="relative mx-auto max-w-5xl">
            <p className="eyebrow text-sm">OMoney</p>
            <h1 className="mt-3 text-4xl font-semibold">{title}</h1>
          </div>
        </section>
      )}

      {page === 'services' && (
        <>
          <section className="section-band bg-[#fcfbf8]">
            <div className="mx-auto max-w-7xl px-4 py-16 md:px-6 md:py-20">
              <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
                {services[locale].map(([serviceTitle, itemCopy], index) => {
                  const Icon = serviceIcons[index] ?? Banknote;
                  return (
                    <article key={serviceTitle} className="trust-card">
                      <div className="trust-card__icon">
                        <Icon size={22} />
                      </div>
                      <h2 className="mt-5 text-xl font-semibold text-[#101e30]">{serviceTitle}</h2>
                      <p className="mt-3 leading-8 text-[#5f6b78]">{itemCopy}</p>
                    </article>
                  );
                })}
              </div>
            </div>
          </section>

          <section className="section-dark section-band">
            <div className="mx-auto grid max-w-7xl gap-8 px-4 py-16 md:px-6 lg:grid-cols-[0.9fr_1.1fr] lg:items-center">
              <div>
                <p className="eyebrow text-[#dec58d]">{rtl ? 'مسیر عملیاتی' : 'Operational flow'}</p>
                <h2 className="mt-3 text-3xl font-semibold md:text-4xl">{serviceCopy.processTitle}</h2>
                <p className="mt-4 leading-8 text-white/70">{serviceCopy.processCopy}</p>
              </div>
              <div className="grid gap-3 sm:grid-cols-2">
                {serviceCopy.steps.map((step, index) => (
                  <article key={step} className="rounded-xl border border-white/10 bg-white/5 p-5">
                    <span className="text-sm font-semibold tracking-widest text-[#dec58d]">
                      {String(index + 1).padStart(2, '0')}
                    </span>
                    <h3 className="mt-4 text-lg font-semibold text-white">{step}</h3>
                  </article>
                ))}
              </div>
            </div>
          </section>

          <section className="section-band">
            <div className="mx-auto max-w-7xl px-4 py-14 md:px-6">
              <div className="overflow-hidden rounded-xl bg-gradient-to-br from-[#0b1624] to-[#060d18] px-6 py-10 text-white shadow-[var(--shadow-lg)] md:px-10">
                <div className="grid gap-6 md:grid-cols-[1fr_auto] md:items-center">
                  <div>
                    <p className="eyebrow text-[#dec58d]">{rtl ? 'مشاوره پیش از انتقال' : 'Pre-transfer advisory'}</p>
                    <h2 className="mt-3 text-3xl font-semibold">{serviceCopy.finalCtaTitle}</h2>
                    <p className="mt-4 max-w-2xl leading-8 text-white/72">{serviceCopy.finalCtaCopy}</p>
                  </div>
                  <a className="btn-primary" href={whatsappHref}>
                    <ClipboardCheck size={18} />
                    WhatsApp
                  </a>
                </div>
              </div>
            </div>
          </section>
        </>
      )}

      {page === 'rates' && (
        <>
          <section className="mx-auto max-w-6xl px-4 py-12 md:px-6">
            <RatesCatalog locale={locale} />
          </section>
          <RatesGuideContent locale={locale} />
        </>
      )}

      {page === 'faq' && <FaqContent locale={locale} />}

      {page === 'contact' && <ContactContent locale={locale} />}

      {isGuideSlug(page) && <CorridorGuideContent locale={locale} slug={page} />}

      {(page === 'terms' || page === 'privacy') && <LegalContent locale={locale} page={page} />}

      {page === 'about' && (
        <section className="section-band bg-[#fcfbf8]">
          <AboutContent locale={locale} />
        </section>
      )}
    </SiteShell>
  );
}

function ContactContent({ locale }: { locale: keyof typeof pages }) {
  const rtl = locale !== 'en';
  const contact = contactPage[locale];
  const whatsappHref = getWhatsAppHref(locale);

  return (
    <>
      <section className="section-band bg-[#fcfbf8]">
        <div className="mx-auto grid max-w-7xl gap-8 px-4 py-16 md:px-6 lg:grid-cols-[1.05fr_0.95fr]">
          <article className="surface rounded-2xl p-6 leading-8 text-[#5f6b78] md:p-8">
            <p className="eyebrow">{rtl ? 'راهنمای تماس' : 'Contact guidance'}</p>
            <h2 className="mt-3 text-3xl font-semibold text-[#101e30]">{contact.introTitle}</h2>
            <div className="mt-6 space-y-5">
              {contact.introBody.map((paragraph) => (
                <p key={paragraph}>{paragraph}</p>
              ))}
            </div>
            <div className="mt-8 rounded-xl border border-[#c7a15b]/25 bg-[#fff8e8] p-5">
              <div className="flex items-center gap-3 text-[#7d5b1c]">
                <Clock size={20} className="shrink-0" />
                <div>
                  <p className="font-semibold">{contact.hoursLabel}</p>
                  <p className="mt-1 text-sm">{contact.hoursDetail}</p>
                </div>
              </div>
            </div>
          </article>

          <div className="space-y-4">
            <article className="trust-card">
              <p className="eyebrow">{contact.prepareTitle}</p>
              <ul className="mt-4 space-y-3 text-[#5f6b78]">
                {contact.prepareItems.map((item) => (
                  <li key={item} className="flex gap-3">
                    <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-[#c7a15b]" />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </article>
            <article className="trust-card">
              <h3 className="text-xl font-semibold text-[#101e30]">{contact.responseTitle}</h3>
              <p className="mt-3 leading-8 text-[#5f6b78]">{contact.responseCopy}</p>
            </article>
          </div>
        </div>
      </section>

      <section className="section-dark section-band">
        <div className="mx-auto grid max-w-7xl gap-8 px-4 py-16 md:px-6 lg:grid-cols-[0.9fr_1.1fr] lg:items-start">
          <div>
            <p className="eyebrow text-[#dec58d]">{rtl ? 'اطلاعات رسمی' : 'Official contact'}</p>
            <h2 className="mt-3 text-3xl font-semibold md:text-4xl">
              {rtl ? 'راه‌های ارتباطی با اومانی' : 'OMoney contact channels'}
            </h2>
            <p className="mt-4 leading-8 text-white/70">
              {rtl
                ? 'برای بررسی مسیر انتقال، مدارک مورد نیاز یا زمان تقریبی پردازش، با تیم پشتیبانی در تماس باشید.'
                : 'Reach our support team about transfer corridors, required documents, and expected processing times.'}
            </p>
            <a href={whatsappHref} className="btn-primary mt-7 inline-flex">
              <Headset size={18} />
              WhatsApp
            </a>
          </div>

          <div className="grid gap-4 md:grid-cols-2">
            <article className="rounded-2xl border border-white/10 bg-white/5 p-6">
              <h3 className="text-xl font-semibold text-white">{rtl ? 'راه‌های ارتباطی' : 'Contact channels'}</h3>
              <div className="mt-5 space-y-4">
                {contactItems[locale].map(([label, value]) => (
                  <div key={label} className="flex items-center justify-between gap-4 border-b border-white/10 pb-4 last:border-b-0 last:pb-0">
                    <span className="text-white/60">{label}</span>
                    <a href={`tel:${value.replaceAll(' ', '')}`} dir="ltr" className="font-sans font-semibold text-white">
                      {value}
                    </a>
                  </div>
                ))}
                <div className="flex items-center justify-between gap-4 border-b border-white/10 pb-4">
                  <span className="text-white/60">{rtl ? 'ایمیل' : 'Email'}</span>
                  <a href="mailto:info@omoney.online" dir="ltr" className="font-sans font-semibold text-white">
                    info@omoney.online
                  </a>
                </div>
                <div className="flex items-center justify-between gap-4 border-b border-white/10 pb-4">
                  <span className="text-white/60">{rtl ? 'تلگرام' : 'Telegram'}</span>
                  <a href="https://t.me/OmoneyEx" target="_blank" rel="noreferrer" dir="ltr" className="font-sans font-semibold text-[#dec58d]">
                    @OmoneyEx
                  </a>
                </div>
                <div className="flex items-center justify-between gap-4">
                  <span className="text-white/60">{rtl ? 'اینستاگرام' : 'Instagram'}</span>
                  <a
                    href="https://www.instagram.com/omoney_ex?igsh=MWNxYnY4OTc5OG1oNA%3D%3D&utm_source=qr"
                    target="_blank"
                    rel="noreferrer"
                    dir="ltr"
                    className="font-sans font-semibold text-[#dec58d]"
                  >
                    @omoney_ex
                  </a>
                </div>
              </div>
            </article>

            <figure className="relative min-h-[360px] overflow-hidden rounded-2xl border border-white/10 bg-[#111]">
              <Image
                src="/images/offices/consultation-desk.webp"
                alt={rtl ? 'فضای مشاوره حرفه‌ای اومانی' : 'OMoney professional consultation office'}
                fill
                className="object-cover"
                sizes="(min-width: 1024px) 520px, 100vw"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-[#060d18] via-transparent to-transparent" />
              <figcaption className="absolute inset-x-0 bottom-0 p-5 text-sm leading-7 text-white/72">
                {rtl ? 'پشتیبانی انسانی، بررسی مدارک و هماهنگی مسیر انتقال.' : 'Human support, document review, and transfer route coordination.'}
              </figcaption>
            </figure>
          </div>
        </div>
      </section>

      <section className="section-band bg-[#fcfbf8]">
        <div className="mx-auto max-w-7xl px-4 py-16 md:px-6">
          <div className="mb-8 max-w-2xl">
            <p className="eyebrow">{rtl ? 'حضور عملیاتی' : 'Operational presence'}</p>
            <h2 className="mt-3 text-3xl font-semibold text-[#101e30]">{contact.officesTitle}</h2>
          </div>
          <div className="grid gap-5 lg:grid-cols-2">
            <CorridorCard
              title={contact.offices[0][0]}
              copy={contact.offices[0][1]}
              eyebrow={rtl ? 'کانال رسمی' : 'Official channel'}
            />
            <CorridorCard
              title={contact.offices[1][0]}
              copy={contact.offices[1][1]}
              eyebrow={rtl ? 'کانال رسمی' : 'Official channel'}
            />
          </div>
        </div>
      </section>
    </>
  );
}

function RatesGuideContent({ locale }: { locale: keyof typeof pages }) {
  const rtl = locale !== 'en';
  const guide = ratesGuide[locale];

  return (
    <>
      <section className="section-band bg-[#fcfbf8]">
        <div className="mx-auto max-w-7xl px-4 py-16 md:px-6">
          <div className="grid gap-8 lg:grid-cols-2">
            <article className="surface rounded-2xl p-6 md:p-8">
              <p className="eyebrow">{rtl ? 'راهنمای نرخ' : 'Rate guidance'}</p>
              <h2 className="mt-3 text-2xl font-semibold text-[#101e30] md:text-3xl">{guide.marketTitle}</h2>
              <div className="mt-5 space-y-4 leading-8 text-[#5f6b78]">
                {guide.marketBody.map((paragraph) => (
                  <p key={paragraph}>{paragraph}</p>
                ))}
              </div>
            </article>
            <article className="surface rounded-2xl p-6 md:p-8">
              <p className="eyebrow">{rtl ? 'طلا و دارایی' : 'Gold and assets'}</p>
              <h2 className="mt-3 text-2xl font-semibold text-[#101e30] md:text-3xl">{guide.goldTitle}</h2>
              <div className="mt-5 space-y-4 leading-8 text-[#5f6b78]">
                {guide.goldBody.map((paragraph) => (
                  <p key={paragraph}>{paragraph}</p>
                ))}
              </div>
            </article>
          </div>
        </div>
      </section>

      <section className="section-dark section-band">
        <div className="mx-auto max-w-4xl px-4 py-14 md:px-6">
          <p className="eyebrow text-[#dec58d]">{rtl ? 'مسیرهای حواله' : 'Remittance corridors'}</p>
          <h2 className="mt-3 text-3xl font-semibold">{guide.corridorTitle}</h2>
          <div className="mt-5 space-y-4 leading-8 text-white/72">
            {guide.corridorBody.map((paragraph) => (
              <p key={paragraph}>{paragraph}</p>
            ))}
          </div>
          <div className="mt-8 flex flex-wrap gap-3">
            <Link href={`/${locale}/faq`} className="btn-ghost text-sm">
              {rtl ? 'سوالات متداول' : 'FAQ'}
            </Link>
            <Link href={`/${locale}/contact`} className="btn-primary text-sm">
              {rtl ? 'تماس با ما' : 'Contact us'}
            </Link>
          </div>
        </div>
      </section>
    </>
  );
}

function AboutContent({ locale }: { locale: keyof typeof pages }) {
  const rtl = locale !== 'en';
  const about = aboutPage[locale];
  const whatsappHref = getWhatsAppHref(locale);

  return (
    <>
      <div className="mx-auto grid max-w-7xl gap-8 px-4 py-16 md:px-6 lg:grid-cols-[1.1fr_0.9fr]">
        <article className="surface rounded-2xl p-6 leading-8 text-[#5f6b78] md:p-8">
          <p className="eyebrow">{rtl ? 'روایت برند' : 'Brand story'}</p>
          <h2 className="mt-3 text-3xl font-semibold text-[#101e30]">
            {rtl ? 'اومانی برای انتقال‌های واقعی، شفاف و قابل اتکا ساخته شده است' : 'OMoney is built for real, transparent, and accountable transfers'}
          </h2>
          <div className="mt-6 space-y-5">
            {about.body.map((paragraph) => (
              <p key={paragraph}>{paragraph}</p>
            ))}
          </div>
        </article>

        <div className="grid gap-4">
          {about.principles.map(([principle, detail], index) => {
            const Icon = [ShieldCheck, FileCheck2, Globe2, Headset][index] ?? ShieldCheck;
            return (
              <article key={principle} className="trust-card">
                <div className="trust-card__icon">
                  <Icon size={22} />
                </div>
                <h3 className="mt-5 text-xl font-semibold text-[#101e30]">{principle}</h3>
                <p className="mt-3 leading-8 text-[#5f6b78]">{detail}</p>
              </article>
            );
          })}
        </div>
      </div>

      <section className="section-dark section-band">
        <div className="mx-auto grid max-w-7xl gap-8 px-4 py-16 md:px-6 lg:grid-cols-[0.9fr_1.1fr] lg:items-start">
          <div>
            <p className="eyebrow text-[#dec58d]">{rtl ? 'اطلاعات رسمی' : 'Official contact'}</p>
            <h2 className="mt-3 text-3xl font-semibold md:text-4xl">{about.contactTitle}</h2>
            <p className="mt-4 leading-8 text-white/70">{about.contactCopy}</p>
            <a href={whatsappHref} className="btn-primary mt-7 inline-flex">
              <Headset size={18} />
              WhatsApp
            </a>
          </div>

          <div className="grid gap-4 md:grid-cols-2">
            <article className="rounded-2xl border border-white/10 bg-white/5 p-6">
              <h3 className="text-xl font-semibold text-white">{rtl ? 'راه‌های ارتباطی' : 'Contact channels'}</h3>
              <div className="mt-5 space-y-4">
                {contactItems[locale].map(([label, value]) => (
                  <div key={label} className="flex items-center justify-between gap-4 border-b border-white/10 pb-4 last:border-b-0 last:pb-0">
                    <span className="text-white/60">{label}</span>
                    <a href={`tel:${value.replaceAll(' ', '')}`} dir="ltr" className="font-sans font-semibold text-white">
                      {value}
                    </a>
                  </div>
                ))}
                <div className="flex items-center justify-between gap-4 border-b border-white/10 pb-4 last:border-b-0 last:pb-0">
                  <span className="text-white/60">{rtl ? 'ایمیل' : 'Email'}</span>
                  <a href="mailto:info@omoney.online" dir="ltr" className="font-sans font-semibold text-white">
                    info@omoney.online
                  </a>
                </div>
                <div className="flex items-center justify-between gap-4 border-b border-white/10 pb-4 last:border-b-0 last:pb-0">
                  <span className="text-white/60">{rtl ? 'تلگرام' : 'Telegram'}</span>
                  <a href="https://t.me/OmoneyEx" target="_blank" rel="noreferrer" dir="ltr" className="font-sans font-semibold text-[#dec58d]">
                    @OmoneyEx
                  </a>
                </div>
                <div className="flex items-center justify-between gap-4">
                  <span className="text-white/60">{rtl ? 'اینستاگرام' : 'Instagram'}</span>
                  <a
                    href="https://www.instagram.com/omoney_ex?igsh=MWNxYnY4OTc5OG1oNA%3D%3D&utm_source=qr"
                    target="_blank"
                    rel="noreferrer"
                    dir="ltr"
                    className="font-sans font-semibold text-[#dec58d]"
                  >
                    @omoney_ex
                  </a>
                </div>
              </div>
            </article>

            <figure className="relative min-h-[360px] overflow-hidden rounded-2xl border border-white/10 bg-[#111]">
              <Image
                src="/images/offices/consultation-desk.webp"
                alt={rtl ? 'فضای مشاوره حرفه‌ای اومانی' : 'OMoney professional consultation office'}
                fill
                className="object-cover"
                sizes="(min-width: 1024px) 520px, 100vw"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-[#060d18] via-transparent to-transparent" />
              <figcaption className="absolute inset-x-0 bottom-0 p-5 text-sm leading-7 text-white/72">
                {rtl ? 'پشتیبانی انسانی، بررسی مدارک و هماهنگی مسیر انتقال.' : 'Human support, document review, and transfer route coordination.'}
              </figcaption>
            </figure>
          </div>
        </div>
      </section>

      <section className="section-band bg-[#fcfbf8]">
        <div className="mx-auto max-w-7xl px-4 py-16 md:px-6">
          <div className="mb-8 max-w-2xl">
            <p className="eyebrow">{rtl ? 'حضور عملیاتی' : 'Operational presence'}</p>
            <h2 className="mt-3 text-3xl font-semibold text-[#101e30]">{about.officesTitle}</h2>
          </div>
          <div className="grid gap-5 lg:grid-cols-2">
            <CorridorCard
              title={about.offices[0][0]}
              copy={about.offices[0][1]}
              eyebrow={rtl ? 'کانال رسمی' : 'Official channel'}
            />
            <CorridorCard
              title={about.offices[1][0]}
              copy={about.offices[1][1]}
              eyebrow={rtl ? 'کانال رسمی' : 'Official channel'}
            />
          </div>
        </div>
      </section>
    </>
  );
}

function FaqContent({ locale }: { locale: keyof typeof pages }) {
  const rtl = locale !== 'en';
  const faq = faqPage[locale];
  const whatsappHref = getWhatsAppHref(locale);

  return (
    <>
      <section className="section-band bg-[#fcfbf8]">
        <div className="mx-auto max-w-7xl px-4 py-16 md:px-6">
          <div className="mb-10 grid gap-6 lg:grid-cols-[0.85fr_1.15fr] lg:items-end">
            <div>
              <p className="eyebrow">{rtl ? 'راهنمای مشتریان' : 'Client guidance'}</p>
              <h2 className="mt-3 text-3xl font-semibold text-[#101e30] md:text-4xl">{faq.introTitle}</h2>
            </div>
            <p className="leading-8 text-[#5f6b78]">{faq.introCopy}</p>
          </div>

          <div className="grid gap-6 lg:grid-cols-2">
            {faq.groups.map((group, groupIndex) => {
              const Icon = [ArrowRightLeft, Globe2, ShieldCheck, Headset][groupIndex] ?? FileCheck2;
              return (
                <section key={group.title} className="surface rounded-2xl p-5 md:p-6">
                  <div className="mb-5 flex items-start gap-3">
                    <div className="trust-card__icon shrink-0">
                      <Icon size={22} />
                    </div>
                    <div>
                      <p className="eyebrow">{String(groupIndex + 1).padStart(2, '0')}</p>
                      <h2 className="mt-1 text-2xl font-semibold text-[#101e30]">{group.title}</h2>
                    </div>
                  </div>

                  <div className="space-y-3">
                    {group.items.map(([question, answer]) => (
                      <details
                        key={question}
                        className="group rounded-xl border border-black/10 bg-white/70 p-4 transition hover:border-[#c7a15b]/45 hover:bg-white"
                      >
                        <summary className="cursor-pointer list-none font-semibold leading-7 text-[#101e30]">
                          <span className="inline-flex w-full items-center justify-between gap-4">
                            {question}
                            <span className="grid h-7 w-7 shrink-0 place-items-center rounded-full bg-[#f3ead8] text-[#8a6421] transition group-open:rotate-45">
                              +
                            </span>
                          </span>
                        </summary>
                        <p className="mt-3 leading-8 text-[#5f6b78]">{answer}</p>
                      </details>
                    ))}
                  </div>
                </section>
              );
            })}
          </div>
        </div>
      </section>

      <section className="section-dark section-band">
        <div className="mx-auto max-w-7xl px-4 py-14 md:px-6">
          <div className="grid gap-6 rounded-2xl border border-white/10 bg-white/5 p-6 md:grid-cols-[1fr_auto] md:items-center md:p-8">
            <div>
              <p className="eyebrow text-[#dec58d]">{rtl ? 'پشتیبانی مستقیم' : 'Direct support'}</p>
              <h2 className="mt-3 text-3xl font-semibold text-white">{faq.ctaTitle}</h2>
              <p className="mt-4 max-w-2xl leading-8 text-white/70">{faq.ctaCopy}</p>
            </div>
            <a href={whatsappHref} className="btn-primary">
              <Headset size={18} />
              WhatsApp
            </a>
          </div>
        </div>
      </section>
    </>
  );
}

function LegalContent({ locale, page }: { locale: keyof typeof pages; page: 'terms' | 'privacy' }) {
  const legal = legalPage[locale][page];
  const rtl = locale !== 'en';
  const fa = locale === 'fa';
  const whatsappHref = getWhatsAppHref(locale);
  const Icon = page === 'terms' ? ClipboardCheck : ShieldCheck;

  return (
    <>
      <section className="section-band bg-[#fcfbf8]">
        <div className="mx-auto grid max-w-7xl gap-8 px-4 py-16 md:px-6 lg:grid-cols-[0.78fr_1.22fr]">
          <aside className="surface-glass sticky top-28 h-fit rounded-2xl p-6">
            <Icon className="text-[#c7a15b]" />
            <h2 className="mt-4 text-2xl font-semibold text-[#101e30]">
              {rtl ? 'خلاصه مهم' : 'Key summary'}
            </h2>
            <p className="mt-4 leading-8 text-[#5f6b78]">{legal.copy}</p>
            <div className="mt-6 rounded-xl border border-[#c7a15b]/25 bg-[#fff8e8] p-4 text-sm leading-7 text-[#7d5b1c]">
              {legal.notice}
            </div>
          </aside>

          <article className="surface rounded-2xl p-6 md:p-8">
            <div className="space-y-5">
              {legal.sections.map(([title, copy], index) => (
                <section key={title} className="border-b border-black/10 pb-5 last:border-b-0 last:pb-0">
                  <div className="flex gap-4">
                    <span className="mt-1 grid h-9 w-9 shrink-0 place-items-center rounded-full bg-[#f3ead8] text-sm font-semibold text-[#8a6421]">
                      {String(index + 1).padStart(2, '0')}
                    </span>
                    <div>
                      <h2 className="text-xl font-semibold text-[#101e30]">{title}</h2>
                      <p className="mt-3 leading-8 text-[#5f6b78]">{copy}</p>
                    </div>
                  </div>
                </section>
              ))}
            </div>
          </article>
        </div>
      </section>

      <section className="section-dark section-band">
        <div className="mx-auto max-w-7xl px-4 py-14 md:px-6">
          <div className="grid gap-6 rounded-2xl border border-white/10 bg-white/5 p-6 md:grid-cols-[1fr_auto] md:items-center md:p-8">
            <div>
              <p className="eyebrow text-[#dec58d]">{rtl ? 'سوال درباره شرایط' : 'Questions about these terms'}</p>
              <h2 className="mt-3 text-3xl font-semibold text-white">
                {rtl ? 'قبل از ثبت درخواست، هر ابهامی را با پشتیبانی اومانی بررسی کنید' : 'Before submitting a request, clarify any question with OMoney support'}
              </h2>
              <p className="mt-4 max-w-2xl leading-8 text-white/70">
                {fa
                  ? 'تیم پشتیبانی می‌تواند درباره مدارک، مسیر انتقال، نرخ نهایی و شرایط پردازش راهنمایی عملیاتی ارائه کند.'
                  : 'Our support team can provide operational guidance on documents, transfer corridors, final rates, and processing conditions.'}
              </p>
            </div>
            <a href={whatsappHref} className="btn-primary">
              <Headset size={18} />
              WhatsApp
            </a>
          </div>
        </div>
      </section>
    </>
  );
}

/**
 * Corridor summary card.
 *
 * OMoney does not publish a staffed street address, so this deliberately renders
 * no map embed and no office address. It describes the served corridor instead,
 * which keeps the page consistent with the organization structured data.
 */
function CorridorCard({
  title,
  copy,
  eyebrow
}: {
  title: string;
  copy: string;
  eyebrow: string;
}) {
  return (
    <article className="surface overflow-hidden rounded-2xl">
      <div className="p-6 pb-4">
        <p className="eyebrow">{eyebrow}</p>
        <h3 className="mt-2 text-2xl font-semibold text-[#101e30]">{title}</h3>
        <p className="mt-2 leading-7 text-[#5f6b78]">{copy}</p>
      </div>
    </article>
  );
}
