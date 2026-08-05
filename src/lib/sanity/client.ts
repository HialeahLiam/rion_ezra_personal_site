import { createClient, type SanityClient } from "next-sanity";

import {
  MISSING_CONFIG_MESSAGE,
  apiVersion,
  dataset,
  isSanityConfigured,
  projectId,
} from "./env";

let cached: SanityClient | null = null;

/**
 * The shared read client.
 *
 * Lazily constructed so that a missing project id surfaces as a readable error
 * at request time rather than as a module-load crash during the build.
 */
export function getClient(): SanityClient {
  if (!isSanityConfigured) {
    throw new Error(MISSING_CONFIG_MESSAGE);
  }

  if (!cached) {
    cached = createClient({
      projectId,
      dataset,
      apiVersion,
      // The App Router caches fetches itself; the CDN would only add a second,
      // slower-to-invalidate layer in front of that.
      useCdn: false,
      perspective: "published",
      stega: false,
    });
  }

  return cached;
}
