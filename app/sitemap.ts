import type { MetadataRoute } from "next";
import { services } from "@/content/services";

// Static export (Cloudflare Pages) needs metadata routes marked static.
export const dynamic = "force-static";

const baseUrl = "https://suzyqsnaviglowsalonandspa.ca";

export default function sitemap(): MetadataRoute.Sitemap {
  const staticRoutes: MetadataRoute.Sitemap = [
    { url: `${baseUrl}/`, priority: 1 },
    { url: `${baseUrl}/services`, priority: 0.9 },
    { url: `${baseUrl}/studio`, priority: 0.7 },
    { url: `${baseUrl}/gallery`, priority: 0.7 },
    { url: `${baseUrl}/reviews`, priority: 0.7 },
    { url: `${baseUrl}/faq`, priority: 0.7 },
    { url: `${baseUrl}/visit`, priority: 0.9 },
    { url: `${baseUrl}/contact`, priority: 0.8 },
  ].map((entry) => ({
    ...entry,
    lastModified: new Date(),
    changeFrequency: "monthly",
  }));

  const serviceRoutes: MetadataRoute.Sitemap = services.map((service) => ({
    url: `${baseUrl}/services/${service.slug}`,
    lastModified: new Date(),
    changeFrequency: "monthly",
    priority: 0.8,
  }));

  return [...staticRoutes, ...serviceRoutes];
}
