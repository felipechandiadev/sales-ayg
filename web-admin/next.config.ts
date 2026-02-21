import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  turbopack: {
    root: __dirname,
  },
  // Allow larger request bodies for server actions (needed for image uploads)
  serverActions: {
    bodySizeLimit: '50mb',
  },
};

export default nextConfig;
