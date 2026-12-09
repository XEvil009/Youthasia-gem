import type { NextConfig } from 'next';

const nextConfig: NextConfig = {
  output: 'standalone',
  poweredByHeader: false,
  reactStrictMode: true,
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
