import type { MetadataRoute } from "next";
import { SITE_URL } from "@/utils/siteUrl";
import { PRIVATE_SECTIONS } from "@/constants/paths";

// The public pages may be crawled; the app pages need an account and show nothing to a crawler
export default function robots(): MetadataRoute.Robots {
  return {
    rules: {
      userAgent: "*",
      allow: "/",
      disallow: PRIVATE_SECTIONS,
    },
    sitemap: `${SITE_URL}/sitemap.xml`,
  };
}
