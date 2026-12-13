import type { Metadata } from 'next';
import Script from 'next/script';
import { Cormorant_Garamond, Plus_Jakarta_Sans } from 'next/font/google';
import './globals.css';
import AncientLandscapeBg from '../components/AncientLandscapeBg';

const serifFont = Cormorant_Garamond({
  subsets: ['latin', 'vietnamese'],
  weight: ['500', '600', '700'],
  variable: '--font-serif',
});

const sansFont = Plus_Jakarta_Sans({
  subsets: ['latin', 'vietnamese'],
  weight: ['400', '500', '600', '700'],
  variable: '--font-sans',
});

export const metadata: Metadata = {
  title: 'PERSONAL HUB — Sơn Thủy Thư Phòng',
  description: 'Không gian quản lý cuộc sống cá nhân phong cách cổ phong sơn thủy',
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="vi" className={`${serifFont.variable} ${sansFont.variable}`}>
      <head>
        <Script src="https://cdn.tailwindcss.com" strategy="beforeInteractive" />
      </head>
      <body className="font-ancient-sans min-h-screen text-[#78634B] antialiased">
        <AncientLandscapeBg />
        <div className="relative z-10 min-h-screen">{children}</div>
      </body>
    </html>
  );
}