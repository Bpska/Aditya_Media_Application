import type { Metadata } from 'next';
import { Inter, Noto_Sans_Oriya, Plus_Jakarta_Sans } from 'next/font/google';
import './globals.css';
import Navbar from '@/components/Navbar';
import Footer from '@/components/Footer';
import { LanguageProvider } from '@/components/LanguageProvider';

const inter = Inter({ subsets: ['latin'], variable: '--font-inter' });
const notoOriya = Noto_Sans_Oriya({ subsets: ['oriya'], variable: '--font-noto-oriya' });
const jakarta = Plus_Jakarta_Sans({
  subsets: ['latin'],
  weight: ['500', '600', '700', '800'],
  variable: '--font-display-face',
});

export const metadata: Metadata = {
  title: {
    default: 'Aditya Foods & Media — Odisha News, Video Gallery, Jatra Shorts & Rasi Phal',
    template: '%s | Aditya Foods & Media',
  },
  description:
    'ଆଦିତ୍ୟ ଫୁଡ୍ସ ଏବଂ ମିଡିଆ (Aditya Foods & Media) — Trusted Odia, English & Hindi news, Sambalpuri music & comedy video gallery, Jatra shorts, daily Panchang & Rasi Phal, and Jatra Kalyan Bima.',
  keywords: [
    'Aditya Media',
    'Aditya Foods and Media',
    'Odisha News',
    'Odia News',
    'Jatra Shorts',
    'Sambalpuri Song',
    'Odia Rasi Phal',
    'Jatra Kalyan Bima',
    'Bhubaneswar Media',
  ],
  openGraph: {
    title: 'Aditya Foods & Media — Odisha News, Video Gallery & Culture',
    description:
      'Regional news in Odia, English & Hindi, official YouTube video gallery, Jatra shorts, and daily Rasi Phal.',
    type: 'website',
    locale: 'en_IN',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Aditya Foods & Media',
    description: 'Odisha News, Video Gallery, Jatra Shorts & Rasi Phal.',
  },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${inter.variable} ${notoOriya.variable} ${jakarta.variable}`}>
      <body className="flex min-h-screen flex-col overflow-x-hidden bg-page text-ink antialiased selection:bg-[#00BAF2]/25 selection:text-[#002E9E]">
        <LanguageProvider>
          <Navbar />
          <main className="flex-1">{children}</main>
          <Footer />
        </LanguageProvider>
      </body>
    </html>
  );
}
