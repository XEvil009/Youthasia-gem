import type { NextConfig } from 'next';
import { YCS_SECURITY_HEADERS } from './src/lib/security/security-headers';

const nextConfig: NextConfig = {
  output: 'standalone',
  poweredByHeader: false,
  reactStrictMode: true,
  async headers() {
    return [
      {
        source: '/(.*)',
        headers: YCS_SECURITY_HEADERS.map(({ key, value }) => ({ key, value })),
      },
    ];
  },
};

export default async function config(): Promise<NextConfig> {
  if (
    process.env.NODE_ENV === 'development' &&
    process.env.YCS_ENABLE_CLOUDFLARE_DEV === '1'
  ) {
    const { initOpenNextCloudflareForDev } = await import(
      '@opennextjs/cloudflare'
    );

    await initOpenNextCloudflareForDev();
  }

  return nextConfig;
}
