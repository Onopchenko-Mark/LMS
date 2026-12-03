import type { MetadataRoute } from "next";
import { SITE_URL } from "@/utils/siteUrl";

// The pages anyone can open (PUBLIC_PATHS in AuthContext)
export default function sitemap(): MetadataRoute.Sitemap {
  return ["/", "/privacy", "/login", "/signup"].map((path) => ({ url: `${SITE_URL}${path}` }));
}
