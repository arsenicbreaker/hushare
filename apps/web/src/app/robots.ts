import type { MetadataRoute } from "next";
import { SITE_URL } from "@/lib/config";

/** Only the public pages belong in a search engine. */
export default function robots(): MetadataRoute.Robots {
  return {
    rules: { userAgent: "*", allow: "/", disallow: ["/app", "/g/", "/open/", "/proof/", "/api/"] },
    sitemap: `${SITE_URL}/sitemap.xml`,
  };
}
