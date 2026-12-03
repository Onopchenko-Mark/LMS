import type { MetadataRoute } from "next";
import { SITE_URL } from "@/utils/siteUrl";

// The public pages may be crawled; the app pages need an account and show nothing to a crawler
export default function robots(): MetadataRoute.Robots {
  return {
    rules: {
      userAgent: "*",
      allow: "/",
      disallow: ["/dashboard", "/currentCourses", "/manageCourses", "/createCourse", "/exploreCourses", "/textEditor"],
    },
    sitemap: `${SITE_URL}/sitemap.xml`,
  };
}
