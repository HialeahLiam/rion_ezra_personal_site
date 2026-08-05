import imageUrlBuilder, { type SanityImageSource } from "@sanity/image-url";

import { dataset, projectId } from "./env";

const builder = imageUrlBuilder({ projectId, dataset });

/**
 * Build a CDN URL for a Sanity image.
 *
 * `next/image` handles most sizing already, so reach for this when you need a
 * raw URL — an `<meta>` tag, a CSS background, a video poster attribute.
 *
 *   urlFor(image).width(1200).url()
 */
export function urlFor(source: SanityImageSource) {
  return builder.image(source);
}
