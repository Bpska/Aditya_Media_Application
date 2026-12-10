import type { Metadata } from 'next';
import { Inter, Noto_Sans_Oriya, Space_Grotesk } from 'next/font/google';
import './globals.css';
import Navbar from '@/components/Navbar';
import Footer from '@/components/Footer';

const inter = Inter({ subsets: ['latin'], variable: '--font-inter' });
const notoOriya = Noto_Sans_Oriya({ subsets: ['oriya'], variable: '--font-noto-oriya' });
const spaceGrotesk = Space_Grotesk({ subsets: ['latin'], weight: ['600', '700'], variable: '--font-display-face' });

export const metadata: Metadata = {
  title: 'Aditya Media — Odisha News, Jatra Shorts, Village Directory & Rasi Phal',
  description:
    'Trusted Odia, English, and Hindi regional news, Jatra shorts & events, Odisha village PIN directory, daily Panchang & Rasi Phal by Aditya Food & Media.',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${inter.variable} ${notoOriya.variable} ${spaceGrotesk.variable}`}>
      <body className="flex min-h-screen flex-col antialiased">
        <Navbar />
        <main className="flex-1">{children}</main>
        <Footer />
      </body>
    </html>
  );
}
