import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  output: "export", // fully static site: deployable to any static host
  trailingSlash: true,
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
