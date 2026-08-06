/**
 * The seam between Sanity documents and the presentational components.
 *
 * `MediaItem` and `MasonryGrid` take flat props and fetch nothing — that is
 * deliberate, and it is why this file exists. Everything that knows about
 * `asset->url`, LQIP strings and mp4/webm pairs lives here, so the components
 * stay ignorant of the CMS and the pages stay ignorant of the CDN.
 */

import type { MasonryItem } from "@/components/MasonryGrid";
import type { MediaItemProps } from "@/components/MediaItem";
import { urlFor, type MediaItem as SanityMediaItem, type SanityImage } from "@/lib/sanity";

/**
 * The widest we ask Sanity for. The originals are 2500px; the largest a cell
 * is ever painted at is a full-bleed phone or a third of a wide desktop, so
 * 1600 is comfortably beyond what any layout can use. Handing `next/image` a
 * smaller source also keeps the optimizer's work — and Vercel's transformation
 * count across 367 images — proportionate.
 */
const MAX_SOURCE_WIDTH = 1600;

/** Poster frames sit behind a video that is about to cover them. */
const POSTER_WIDTH = 800;

/** `sizes` for the 3-up desktop / 2-up mobile stills galleries. */
export const STILLS_SIZES = "(max-width: 768px) 50vw, 33vw";

/** `sizes` for the 2-up desktop / 1-up mobile film grids. */
export const FILM_SIZES = "(max-width: 768px) 100vw, 50vw";

/** A CDN URL for a projected image, or null if the reference did not resolve. */
export function imageUrl(image: SanityImage | null, width: number): string | null {
  const asset = image?.asset;
  if (!asset?._id) return null;
  return urlFor({ _type: "image", asset: { _type: "reference", _ref: asset._id } })
    .width(width)
    .auto("format")
    .url();
}

/** The base64 LQIP, when the asset has one. */
export function blurUrl(image: SanityImage | null): string | undefined {
  return image?.asset?.lqip ?? undefined;
}

type ToPropsOptions = {
  sizes?: string;
  /** Skips lazy-loading. Only ever true for what is already above the fold. */
  priority?: boolean;
};

/**
 * One Sanity media item as component props, or null when the document is not
 * renderable — a picture whose asset was unlinked, a clip with no mp4. Null is
 * returned rather than thrown: one broken document should drop one cell out of
 * a 99-image gallery, not take the page down.
 */
export function toMediaProps(
  item: SanityMediaItem,
  { sizes, priority }: ToPropsOptions = {},
): MediaItemProps | null {
  // The document's own ratio is authoritative — it came off the real file at
  // import. Only fall back to the asset's dimensions if it is missing.
  const dimensions = item.image?.asset;
  const aspectRatio =
    item.aspectRatio > 0
      ? item.aspectRatio
      : dimensions?.width && dimensions?.height
        ? dimensions.width / dimensions.height
        : 1;

  const alt = item.alt ?? "";

  if (item.kind === "video") {
    const mp4 = item.video?.mp4?.url;
    // The mp4 is the one every browser can play; without it there is nothing
    // to show. The webm is an optimisation and may legitimately be absent.
    if (!mp4) return null;

    return {
      kind: "video",
      src: mp4,
      webmSrc: item.video?.webm?.url ?? undefined,
      poster: imageUrl(item.poster, POSTER_WIDTH) ?? undefined,
      aspectRatio,
      alt,
    };
  }

  const src = imageUrl(item.image, MAX_SOURCE_WIDTH);
  if (!src) return null;

  return {
    kind: "image",
    src,
    blurDataURL: blurUrl(item.image),
    aspectRatio,
    alt,
    sizes,
    priority,
  };
}

type ToItemsOptions = ToPropsOptions & {
  /**
   * How many leading items load eagerly. The rest stay lazy — `/portfolio` is
   * 21,000px tall and must not fetch 99 images on load.
   */
  priorityCount?: number;
};

/**
 * A gallery's media as `MasonryGrid` items, in the order Sanity returned them.
 * Order is Rion's curation and is never re-sorted here; unrenderable documents
 * are dropped, which closes the gap rather than reordering around it.
 */
export function toMasonryItems(
  media: SanityMediaItem[] | null | undefined,
  { sizes, priorityCount = 0 }: ToItemsOptions = {},
): MasonryItem[] {
  if (!media?.length) return [];

  const items: MasonryItem[] = [];
  for (const item of media) {
    const props = toMediaProps(item, {
      sizes,
      // Counted over what we actually render, so dropped documents do not
      // silently spend the priority budget.
      priority: items.length < priorityCount,
    });
    if (props) items.push({ ...props, id: item._id });
  }

  return items;
}
