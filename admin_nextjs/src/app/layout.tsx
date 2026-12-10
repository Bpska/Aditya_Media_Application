import type { Metadata, Viewport } from 'next';
import localFont from 'next/font/local';
import './globals.css';
import PwaRegister from '@/components/PwaRegister';

const inter = localFont({ src: './fonts/Inter.ttf', weight: '100 900', variable: '--font-inter' });
const notoOriya = localFont({ src: './fonts/NotoSansOriya.ttf', weight: '100 900', variable: '--font-noto-oriya' });
const spaceGrotesk = localFont({ src: './fonts/SpaceGrotesk.ttf', weight: '300 700', variable: '--font-display-face' });

export const metadata: Metadata = {
  title: 'Aditya Media Admin',
  robots: { index: false, follow: false },
  applicationName: 'Aditya Media Admin',
  appleWebApp: { capable: true, title: 'AM Admin', statusBarStyle: 'black-translucent' },
  icons: {
    icon: '/favicon.ico?v=2',
    shortcut: '/icons/icon-192.png?v=2',
    apple: '/icons/apple-touch-icon.png?v=2',
  },
};

export const viewport: Viewport = { themeColor: '#F59E0B', width: 'device-width', initialScale: 1 };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${inter.variable} ${notoOriya.variable} ${spaceGrotesk.variable}`}>
      <body className="min-h-screen antialiased">{children}<PwaRegister /></body>
    </html>
  );
}
