import { loadProfile, validateLaunch } from './src/lib/profile.cjs';
import { PHASE_PRODUCTION_BUILD } from 'next/constants';
import type { NextConfig } from 'next';
const config: NextConfig = {
  devIndicators: false,
  poweredByHeader: false,
  skipTrailingSlashRedirect: true,
  async headers() {
    return [
      {
        source: '/:path*',
        headers: [
          { key: 'X-Content-Type-Options', value: 'nosniff' },
          { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
          { key: 'X-Frame-Options', value: 'SAMEORIGIN' },
          ...(process.env.SITE_ENV !== 'production'
            ? [{ key: 'X-Robots-Tag', value: 'noindex, nofollow, noarchive' }]
            : []),
        ],
      },
    ];
  },
};
export default function nextConfig(phase: string) {
  if (phase === PHASE_PRODUCTION_BUILD) {
    const id = process.env.BRAND_ID;
    validateLaunch(id, loadProfile(id), process.env);
  }
  return config;
}
