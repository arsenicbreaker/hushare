import type { MetadataRoute } from "next";
import { PAGES } from "@/docs";
import { docPath } from "@/docs/parts";
import { SITE_URL } from "@/lib/config";

export default function sitemap(): MetadataRoute.Sitemap {
  return ["/", ...PAGES.map(({ slug }) => docPath(slug))].map((path) => ({ url: SITE_URL + path }));
}
