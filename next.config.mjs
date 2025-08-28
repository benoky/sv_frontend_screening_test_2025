import bundleAnalyzer from '@next/bundle-analyzer';

const withBundleAnalyzer = bundleAnalyzer({
  enabled: process.env.ANALYZE === 'true',
});

/** @type {import('next').NextConfig} */
const nextConfig = {
  // 기본 Next.js 설정
  experimental: {
    // 성능 최적화를 위한 실험적 기능들
    optimizePackageImports: ['voyage-design-system'],
  },
  // 번들 최적화 설정
  webpack: (config, { isServer }) => {
    // 클라이언트 사이드에서만 적용되는 최적화
    if (!isServer) {
      config.resolve.fallback = {
        ...config.resolve.fallback,
        fs: false,
        net: false,
        tls: false,
      };
    }
    return config;
  },
};

export default withBundleAnalyzer(nextConfig);
