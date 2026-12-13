import type { Metadata } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: 'PERSONAL HUB — Your Life, Organized',
  description: 'A personal life management workspace.',
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="vi"><body>{children}</body></html>;
}
