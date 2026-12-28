import type { Metadata, Viewport } from 'next';
import { DM_Sans, Outfit, Playfair_Display } from 'next/font/google';
import localFont from 'next/font/local';
import './globals.css';
import Navbar from '@/components/Navbar';
import Footer from '@/components/Footer';
import KeyboardNavAndScroll from '@/components/KeyboardNavAndScroll';
import { LanguageProvider } from '@/components/LanguageProvider';
import { HTML_LANG } from '@/lib/i18n';
import { getRequestLanguage } from '@/lib/request-language';
import { getWebsiteConfig, mediaUrl } from '@/lib/api';

const dmSans = DM_Sans({
  subsets: ['latin'],
  weight: ['400', '500', '600', '700'],
  variable: '--font-body',
});
const notoOriya = localFont({
  src: './fonts/NotoSansOriya.ttf',
  weight: '100 900',
  variable: '--font-noto-oriya',
});
const outfit = Outfit({
  subsets: ['latin'],
  weight: ['500', '600', '700', '800'],
  variable: '--font-display-face',
});
const playfair = Playfair_Display({
  subsets: ['latin'],
  weight: ['600', '700'],
  style: ['normal', 'italic'],
  variable: '--font-serif-accent',
});

export const viewport: Viewport = {
  themeColor: '#002e9e',
  width: 'device-width',
  initialScale: 1,
};

export const metadata: Metadata = {
  metadataBase: new URL('https://adityamedia.in'),
  alternates: {
    canonical: 'https://adityamedia.in',
  },
  title: {
    default: 'Aditya Media — Odisha News, Acting Auditions, Ama Sarira & Doctor Consultancy',
    template: '%s | Aditya Media',
  },
  description:
    'ଆଦିତ୍ୟ ମିଡିଆ (Aditya Media) — Official Odisha platform for Acting Auditions, Medical & Doctor Consultancy, Odia/English/Hindi news, Jatra Shorts, and daily Rasi Phal.',
  keywords: [
    'Aditya Media',
    'Odisha News',
    'Odia News',
    'Acting Auditions Odisha',
    'Medical Doctor Consultancy Odisha',
    'Jatra Shorts',
    'Sambalpuri Song',
    'Odia Rasi Phal',
    'Bhubaneswar Media',
    'Cuttack Auditions',
  ],
  other: {
    'geo.region': 'IN-OR',
    'geo.placename': 'Bhubaneswar, Odisha, India',
    'geo.position': '20.2961;85.8245',
    ICBM: '20.2961, 85.8245',
  },
  openGraph: {
    title: 'Aditya Media — Odisha News, Acting Auditions, Ama Sarira & Doctor Consultancy',
    description:
      'Verified Acting Auditions, Medical & Doctor Consultancy, Jatra Shorts, and daily Rasi Phal in Bhubaneswar & Cuttack, Odisha.',
    url: 'https://adityamedia.in',
    siteName: 'Aditya Media',
    type: 'website',
    locale: 'en_IN',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Aditya Media — Odisha Official Platform',
    description: 'Acting Auditions, Medical Consultancy, Video Gallery & Rasi Phal.',
  },
};

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const [lang, websiteCfg] = await Promise.all([getRequestLanguage(), getWebsiteConfig()]);
  const links = websiteCfg?.['website.links'];
  const about = websiteCfg?.['website.about'];
  const logoUrl = mediaUrl(websiteCfg?.['website.logoUrl']) ?? undefined;

  return (
    <html lang={HTML_LANG[lang]} className={`${dmSans.variable} ${notoOriya.variable} ${outfit.variable} ${playfair.variable}`}>
      <body className="flex min-h-screen flex-col bg-page text-ink antialiased selection:bg-amber/25 selection:text-brown-deep">
        <LanguageProvider initialLang={lang}>
          <KeyboardNavAndScroll />
          <a className="skip-link" href="#site-content">Skip to content</a>
          <Navbar links={links} logoUrl={logoUrl} />
          <main id="site-content" className="site-main min-w-0 flex-1">{children}</main>
          <Footer links={links} about={about} logoUrl={logoUrl} />
        </LanguageProvider>
      </body>
    </html>
  );
}
