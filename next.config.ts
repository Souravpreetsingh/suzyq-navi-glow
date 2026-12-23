import type { NextConfig } from "next";

/**
 * `NEXT_OUTPUT=export` builds a fully static site for Cloudflare Pages
 * (`npm run build:cloudflare`). The regular build stays a server build so
 * `npm start` keeps working locally.
 */
const isExport = process.env.NEXT_OUTPUT === "export";

const nextConfig: NextConfig = {
  outputFileTracingRoot: process.cwd(),
  ...(isExport ? { output: "export" as const } : {}),
  images: {
    // Assets are pre-sized local files; unoptimized keeps the app portable
    // to static/edge deployments (e.g. Cloudflare) without a sharp runtime.
    unoptimized: true,
  },
};

export default nextConfig;
