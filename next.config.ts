import type { NextConfig } from "next";

// Static export: the whole app is plain files, so it runs offline and needs no server.
// cacheComponents and partialPrefetching are not supported with static export (Next 16 docs).
const nextConfig: NextConfig = {
  output: "export",
  images: { unoptimized: true },
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
