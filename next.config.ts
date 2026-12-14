import type { NextConfig } from 'next';
<<<<<<< HEAD

const nextConfig: NextConfig = {
  reactStrictMode: true,
  poweredByHeader: false,
  async redirects() {
    return [{ source: '/login', destination: '/', permanent: false }];
  },
  async headers() {
    return [
      {
        source: '/(.*)',
        headers: [
          { key: 'X-Content-Type-Options', value: 'nosniff' },
          { key: 'X-Frame-Options', value: 'SAMEORIGIN' },
          { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
          { key: 'Permissions-Policy', value: 'camera=(), microphone=(), geolocation=()' },
        ],
      },
    ];
  },
};

=======
const nextConfig: NextConfig = { reactStrictMode: true };
>>>>>>> 4dc71bf1bdf05ba08d7ff8a01e70af7ee0a30daf
export default nextConfig;
