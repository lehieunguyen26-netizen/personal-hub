import type { Metadata, Viewport } from 'next';
import { Cormorant_Garamond, Plus_Jakarta_Sans } from 'next/font/google';
import './globals.css';
import LandscapeBackground from '@/components/layout/LandscapeBackground';
import { ProfileProvider } from '@/components/providers/ProfileProvider';
import { UiProvider } from '@/components/providers/UiProvider';

const serifFont = Cormorant_Garamond({ subsets: ['latin', 'vietnamese'], weight: ['500', '600', '700'], variable: '--font-serif', display: 'swap' });
const sansFont = Plus_Jakarta_Sans({ subsets: ['latin', 'vietnamese'], weight: ['400', '500', '600', '700'], variable: '--font-sans', display: 'swap' });

export const metadata: Metadata = {
  title: { default: 'PERSONAL HUB — Sơn Thủy Thư Phòng', template: '%s · PERSONAL HUB' },
  description: 'Không gian quản lý cuộc sống cá nhân: tài chính, sức khỏe, kiến thức, ý tưởng, quán ăn và công việc.',
  applicationName: 'PERSONAL HUB',
  robots: { index: false, follow: false },
  appleWebApp: { capable: true, title: 'PERSONAL HUB', statusBarStyle: 'default' },
};

export const viewport: Viewport = {
  themeColor: '#F5F0E6',
  width: 'device-width',
  initialScale: 1,
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="vi" className={`${serifFont.variable} ${sansFont.variable}`} data-motion="on" data-scenery="on" data-fontsize="md">
      <body className="min-h-screen bg-ivory font-sans text-wood antialiased">
        <LandscapeBackground />
        <ProfileProvider>
          <UiProvider>
            <div className="relative z-10 min-h-screen">{children}</div>
          </UiProvider>
        </ProfileProvider>
      </body>
    </html>
  );
}
