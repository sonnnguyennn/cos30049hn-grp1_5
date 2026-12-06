import type { NextConfig } from 'next';

const nextConfig: NextConfig = {
  async redirects() {
    return [
      { source: '/', destination: '/dashboard', permanent: false },
      {
        source: '/dashboard/prediction',
        destination: '/dashboard/prediction/manual-analysis',
        permanent: false,
      },
      {
        source: '/dashboard/model-evaluation',
        destination: '/dashboard/edge-benchmark',
        permanent: false,
      },
    ];
  },
  cacheComponents: true,
  partialPrefetching: true,
  turbopack: {
    rules: {
      '*.css': {
        loaders: ['@tailwindcss/turbopack'],
        as: '*.css',
      },
    },
  },
};

export default nextConfig;
