/**
 * The data layer for the site. Pages import from here, never from `client.ts`
 * or `queries.ts` directly.
 *
 * Every function below runs on the server. Fetch in a Server Component and pass
 * the result down as props — the presentational components take data, they do
 * not go and get it.
 */

import { sanityFetch } from "./fetch";
import {
  ABOUT_QUERY,
  FILM_INDEX_QUERY,
  FILM_PROJECT_BY_SLUG_QUERY,
  FILM_SLUGS_QUERY,
  GALLERY_BY_SLUG_QUERY,
  GALLERY_SLUGS_QUERY,
  SERIES_BY_SLUG_QUERY,
  SITE_SETTINGS_QUERY,
} from "./queries";
import type {
  About,
  FilmIndex,
  FilmProject,
  Gallery,
  Series,
  SiteSettings,
} from "./types";

/**
 * One gallery and all its media, in curated order.
 * Slugs match the routes: `portfolio`, `human`, `film`, `wtf`, `home`, and one
 * per film page (`247`, `itrd`, `intro`, …).
 */
export function getGalleryBySlug(slug: string): Promise<Gallery | null> {
  return sanityFetch<Gallery | null>(GALLERY_BY_SLUG_QUERY, {
    params: { slug },
    tags: ["gallery", `gallery:${slug}`],
  });
}

export function getGallerySlugs(): Promise<string[]> {
  return sanityFetch<string[]>(GALLERY_SLUGS_QUERY, { tags: ["gallery"] });
}

/** Every film project, grouped by series, with standalone films alongside. */
export function getFilmIndex(): Promise<FilmIndex> {
  return sanityFetch<FilmIndex>(FILM_INDEX_QUERY, {
    tags: ["film", "series"],
  });
}

export function getFilmProjectBySlug(slug: string): Promise<FilmProject | null> {
  return sanityFetch<FilmProject | null>(FILM_PROJECT_BY_SLUG_QUERY, {
    params: { slug },
    tags: ["film", `film:${slug}`],
  });
}

/** `/itrd` is a series hub — a video and a stills gallery, plus its episodes. */
export function getSeriesBySlug(slug: string): Promise<Series | null> {
  return sanityFetch<Series | null>(SERIES_BY_SLUG_QUERY, {
    params: { slug },
    tags: ["series", `series:${slug}`],
  });
}

/** All film-detail slugs, projects and series hubs together, for `/[project]`. */
export function getFilmSlugs(): Promise<string[]> {
  return sanityFetch<string[]>(FILM_SLUGS_QUERY, { tags: ["film", "series"] });
}

/** The `/wtf` singleton: bio, email, Instagram. */
export function getAbout(): Promise<About | null> {
  return sanityFetch<About | null>(ABOUT_QUERY, { tags: ["about"] });
}

export function getSiteSettings(): Promise<SiteSettings | null> {
  return sanityFetch<SiteSettings | null>(SITE_SETTINGS_QUERY, {
    tags: ["siteSettings"],
  });
}

export { urlFor } from "./image";
export { getClient } from "./client";
export { isSanityConfigured } from "./env";
export * from "./types";
