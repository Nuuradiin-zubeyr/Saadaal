import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Pages read live data (mock now, PostgreSQL later) on every request, so the
  // prototype keeps the classic rendering model. Cache Components can be
  // adopted later once real data and caching rules are known.
  cacheComponents: false,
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
