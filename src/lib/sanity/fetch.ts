import { getClient } from "./client";

/** Seconds. Overridable per call; content changes here are not time-critical. */
const DEFAULT_REVALIDATE = 60;

interface FetchOptions {
  /** GROQ parameters. */
  params?: Record<string, unknown>;
  /** Cache tags, so a webhook can invalidate one gallery instead of the site. */
  tags?: string[];
  /** Seconds, or `false` to cache until a tag is revalidated. */
  revalidate?: number | false;
}

/**
 * Typed wrapper around `client.fetch` that wires results into the App Router
 * cache. Server-side only — it is never bundled into a Client Component.
 */
export async function sanityFetch<T>(
  query: string,
  { params = {}, tags = [], revalidate = DEFAULT_REVALIDATE }: FetchOptions = {},
): Promise<T> {
  return getClient().fetch<T>(query, params, {
    next: { revalidate, tags },
  });
}
