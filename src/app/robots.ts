import type { MetadataRoute } from "next";
import { SITE_URL } from "@/lib/site";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: {
      userAgent: "*",
      allow: "/",
      // `/studio` is the CMS and `/dev` is the component gallery. Neither is
      // secret, but neither should turn up in search results either.
      disallow: ["/studio", "/dev"],
    },
    sitemap: `${SITE_URL}/sitemap.xml`,
  };
}
