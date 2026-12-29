import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Produces .next/standalone: a small server with only the files it needs.
  output: "standalone",
  // Make sure the native SQLite binary is copied too.
  outputFileTracingIncludes: { "/*": ["./node_modules/better-sqlite3/**/*"] },
};

export default nextConfig;
