import type { NextConfig } from "next";
import { resolve } from "node:path";

// Un solo .env en la raíz del monorepo (no pisa variables ya definidas en el entorno)
try {
  process.loadEnvFile(resolve(__dirname, "../.env"));
} catch {}

const nextConfig: NextConfig = {
  turbopack: {
    root: __dirname,
  },
  experimental: {
    serverActions: {
      bodySizeLimit: '100mb',
    },
  },
  images: {
    remotePatterns: [
      {
        protocol: 'https',
        hostname: 'pub-*.r2.dev',
      },
      {
        protocol: 'https',
        hostname: '*.r2.dev',
      },
    ],
  },
};

export default nextConfig;
