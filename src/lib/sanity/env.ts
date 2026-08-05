/**
 * Sanity connection settings, read from the environment.
 *
 * Set these in `.env.local` (gitignored) and in the Vercel project settings:
 *
 *   NEXT_PUBLIC_SANITY_PROJECT_ID=xxxxxxxx
 *   NEXT_PUBLIC_SANITY_DATASET=production
 *   SANITY_API_READ_TOKEN=sk...        # only needed for draft previews
 *
 * Nothing here throws at import time on purpose — a missing project id must not
 * break `next build` for the parts of the site that never touch the CMS. The
 * failure is raised where it can be reported usefully instead: `getClient()`
 * throws, and `/studio` renders setup instructions.
 */

export const projectId = process.env.NEXT_PUBLIC_SANITY_PROJECT_ID ?? "";

export const dataset = process.env.NEXT_PUBLIC_SANITY_DATASET ?? "production";

/**
 * Pinned API date. GROQ results are versioned by this — bumping it can change
 * query behaviour, so change it deliberately, not incidentally.
 */
export const apiVersion =
  process.env.NEXT_PUBLIC_SANITY_API_VERSION ?? "2026-08-05";

/** Server-only token. Required for reading drafts; unused for published reads. */
export const readToken = process.env.SANITY_API_READ_TOKEN ?? "";

/** True once a project id is present. */
export const isSanityConfigured = projectId.length > 0;

export const MISSING_CONFIG_MESSAGE =
  "Sanity is not configured. Set NEXT_PUBLIC_SANITY_PROJECT_ID (and optionally " +
  "NEXT_PUBLIC_SANITY_DATASET) in .env.local. See sanity/README.md.";
