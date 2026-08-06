import type { MetadataRoute } from "next";
import { getFilmSlugs } from "@/lib/sanity";
import { SITE_URL, STATIC_ROUTES } from "@/lib/site";

/**
 * All 13 routes: the five in the nav, plus one per film project and series hub.
 *
 * The film slugs are read from Sanity rather than listed here so the sitemap
 * cannot drift from `/[project]`'s `generateStaticParams`, which reads the
 * same query. Orphan Squarespace paths (`/test`, `/insanepitch`, `/muha`, …)
 * are deliberately absent — they are out of scope and are not being ported.
 */
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const filmSlugs = await getFilmSlugs();
  const lastModified = new Date();

  return [
    ...STATIC_ROUTES.map((route) => ({
      url: `${SITE_URL}${route}`,
      lastModified,
      changeFrequency: "monthly" as const,
      // The homepage and the two big galleries are the entry points.
      priority: route === "/" ? 1 : route === "/portfolio" ? 0.9 : 0.8,
    })),
    ...filmSlugs.map((slug) => ({
      url: `${SITE_URL}/${slug}`,
      lastModified,
      changeFrequency: "yearly" as const,
      priority: 0.6,
    })),
  ];
}
