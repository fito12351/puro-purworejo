import type { NextConfig } from 'next';

const nextConfig: NextConfig = {
  transpilePackages: ['@puro/shared', '@puro/ui-softy'],
  images: {
    unoptimized: true,
  },
};

export default nextConfig;
