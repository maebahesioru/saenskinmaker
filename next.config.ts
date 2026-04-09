import type { NextConfig } from 'next';

const nextConfig: NextConfig = {
  // Turbopack設定
  turbopack: {
    root: '.',
  },
  
  webpack: (config) => {
    config.resolve.alias = {
      ...config.resolve.alias,
      'sharp$': false,
      'onnxruntime-node$': false,
    };

    config.resolve.fallback = {
      ...config.resolve.fallback,
      fs: false,
      path: false,
      crypto: false,
    };

    return config;
  },
};

export default nextConfig;
