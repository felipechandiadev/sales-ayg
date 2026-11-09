import path from 'node:path';
import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // El design system (@felipechandiadev/ui) entrega CSS Modules sin compilar
  transpilePackages: ['@felipechandiadev/ui'],
  turbopack: {
    // Sube a la raíz común: el design system se enlaza desde ../../kai-ui (fuera de web-admin)
    root: path.resolve(__dirname, '../..'),
  },
  // Allow large multipart bodies for server actions (used by file uploads)
  experimental: {
    serverActions: {
      bodySizeLimit: '100mb', // default is 1mb
    },
  },
};

export default nextConfig;
