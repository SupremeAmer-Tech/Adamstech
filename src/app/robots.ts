import type { MetadataRoute } from "next";
import { env } from "@/lib/env";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      {
        userAgent: "*",
        allow: "/",
        // Private screens have nothing for a search engine to index.
        disallow: ["/admin", "/staff", "/orders", "/support", "/notifications", "/profile", "/api/", "/payments/", "/auth/"],
      },
    ],
    sitemap: `${env.siteUrl}/sitemap.xml`,
  };
}
