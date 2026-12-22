import type { Metadata, Viewport } from 'next';
import { Inter, Noto_Sans_Oriya, Plus_Jakarta_Sans } from 'next/font/google';
import './globals.css';
import Navbar from '@/components/Navbar';
import Footer from '@/components/Footer';
import WebsiteSplash from '@/components/WebsiteSplash';
import { LanguageProvider } from '@/components/LanguageProvider';
import { HTML_LANG } from '@/lib/i18n';
import { getRequestLanguage } from '@/lib/request-language';

const inter = Inter({ subsets: ['latin'], variable: '--font-inter' });
const notoOriya = Noto_Sans_Oriya({ subsets: ['oriya'], variable: '--font-noto-oriya' });
const jakarta = Plus_Jakarta_Sans({
  subsets: ['latin'],
  weight: ['500', '600', '700', '800'],
  variable: '--font-display-face',
});

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
};

export const metadata: Metadata = {
  metadataBase: new URL('https://adityamedia.in'),
  alternates: {
    canonical: 'https://adityamedia.in',
  },
  title: {
    default: 'Aditya Media — Odisha News, Acting Auditions, Kalyan Bima & Doctor Consultancy',
    template: '%s | Aditya Media',
  },
  description:
    'ଆଦିତ୍ୟ ମିଡିଆ (Aditya Media) — Official Odisha platform for Acting Auditions, Jatra Kalyan Bima Insurance, Medical & Doctor Consultancy, Odia/English/Hindi news, Jatra Shorts, and daily Rasi Phal.',
  keywords: [
    'Aditya Media',
    'Odisha News',
    'Odia News',
    'Acting Auditions Odisha',
    'Jatra Kalyan Bima',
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
    title: 'Aditya Media — Odisha News, Acting Auditions, Kalyan Bima & Doctor Consultancy',
    description:
      'Verified Acting Auditions, Kalyan Bima Insurance, Medical & Doctor Consultancy, Jatra Shorts, and daily Rasi Phal in Bhubaneswar & Cuttack, Odisha.',
    url: 'https://adityamedia.in',
    siteName: 'Aditya Media',
    type: 'website',
    locale: 'en_IN',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Aditya Media — Odisha Official Platform',
    description: 'Acting Auditions, Kalyan Bima, Medical Consultancy, Video Gallery & Rasi Phal.',
  },
};

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const lang = await getRequestLanguage();

  return (
    <html lang={HTML_LANG[lang]} className={`${inter.variable} ${notoOriya.variable} ${jakarta.variable}`}>
      <body className="flex min-h-screen flex-col bg-page text-ink antialiased selection:bg-[#00BAF2]/25 selection:text-[#002E9E]">
        <WebsiteSplash />
        <LanguageProvider initialLang={lang}>
          <Navbar />
          <main className="min-w-0 flex-1">{children}</main>
          <Footer />
        </LanguageProvider>
      </body>
    </html>
  );
}
