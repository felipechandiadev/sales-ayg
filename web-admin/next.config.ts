import type { NextConfig } from "next";
import { resolve } from "node:path";

// Un solo .env en la raíz del monorepo (no pisa variables ya definidas en el entorno)
try {
  process.loadEnvFile(resolve(__dirname, "../.env"));
} catch {}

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
