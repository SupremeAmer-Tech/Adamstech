import type { MetadataRoute } from "next";
import { env } from "@/lib/env";

export default function sitemap(): MetadataRoute.Sitemap {
  const pages: { path: string; priority: number }[] = [
    { path: "", priority: 1 },
    { path: "/projects", priority: 0.8 },
    { path: "/testimonials", priority: 0.7 },
    { path: "/about", priority: 0.7 },
    { path: "/guide", priority: 0.6 },
    { path: "/quick-order", priority: 0.6 },
    { path: "/privacy", priority: 0.3 },
  ];
  return pages.map(({ path, priority }) => ({ url: `${env.siteUrl}${path}`, priority }));
}
