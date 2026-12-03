import type { MetadataRoute } from "next";
import { SITE_URL } from "@/utils/siteUrl";
import { PUBLIC_PATHS } from "@/constants/paths";

// The pages anyone can open
export default function sitemap(): MetadataRoute.Sitemap {
  return PUBLIC_PATHS.map((path) => ({ url: `${SITE_URL}${path}` }));
}
