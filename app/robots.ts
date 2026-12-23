import type { MetadataRoute } from "next";

// Static export (Cloudflare Pages) needs metadata routes marked static.
export const dynamic = "force-static";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [{ userAgent: "*", allow: "/" }],
    sitemap: "https://suzyqsnaviglowsalonandspa.ca/sitemap.xml",
  };
}
