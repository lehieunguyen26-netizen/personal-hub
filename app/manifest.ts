import type { MetadataRoute } from 'next';

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: 'PERSONAL HUB',
    short_name: 'Personal Hub',
    description: 'Không gian quản lý cuộc sống cá nhân',
    start_url: '/',
    display: 'standalone',
    background_color: '#F5F0E6',
    theme_color: '#F5F0E6',
    icons: [{ src: '/icon.svg', sizes: 'any', type: 'image/svg+xml' }],
  };
}
