/**
 * Facts about the deployed site that metadata, the sitemap and robots.txt all
 * need to agree on.
 */

/**
 * The canonical origin, no trailing slash.
 *
 * Vercel sets `VERCEL_PROJECT_PRODUCTION_URL` to the production domain on every
 * deployment including previews, so a preview build still emits production
 * canonicals rather than pointing search engines at a preview URL. Set
 * `NEXT_PUBLIC_SITE_URL` to override.
 */
export const SITE_URL = (
  process.env.NEXT_PUBLIC_SITE_URL ??
  (process.env.VERCEL_PROJECT_PRODUCTION_URL
    ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`
    : "https://www.rionezra.com")
).replace(/\/$/, "");

export const SITE_NAME = "Rion Ezra";

/** The meta title carried over from the live site. */
export const SITE_TITLE =
  "Los Angeles based Photographer and Commercial Director";

export const SITE_DESCRIPTION =
  "Rion Ezra — Director, Producer and Photographer based in Los Angeles. Film and stills.";

/** The five routes in the nav, plus `/`. Film pages come from Sanity. */
export const STATIC_ROUTES = ["/", "/film", "/portfolio", "/human", "/wtf"];
