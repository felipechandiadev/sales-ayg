import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // El design system (@felipechandiadev/ui) entrega CSS Modules sin compilar
  transpilePackages: ['@felipechandiadev/ui'],
  turbopack: {
    root: __dirname,
  },
  // Allow large multipart bodies for server actions (used by file uploads)
  experimental: {
    serverActions: {
      bodySizeLimit: '100mb', // default is 1mb
    },
  },
};

export default nextConfig;
