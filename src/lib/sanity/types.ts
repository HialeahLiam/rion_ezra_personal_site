import type { PortableTextBlock } from "@portabletext/react";

/**
 * Hand-written result types for the projections in `queries.ts`.
 *
 * These describe what the queries return, not what the schemas contain — if you
 * change a projection, change the type next to it.
 */

export interface SanityImageAsset {
  _id: string;
  url: string;
  /** Base64 LQIP from the asset metadata, for `next/image` `placeholder="blur"`. */
  lqip: string | null;
  width: number | null;
  height: number | null;
}

export interface SanityImage {
  asset: SanityImageAsset | null;
  hotspot?: { x: number; y: number; height: number; width: number } | null;
}

export interface SanityFile {
  url: string | null;
  mimeType: string | null;
}

export type MediaKind = "image" | "video";

/** One entry in a gallery: an image, or a looping video that replaced a GIF. */
export interface MediaItem {
  _id: string;
  kind: MediaKind;
  alt: string;
  /** width / height. Always present — the grid reserves space from it. */
  aspectRatio: number;
  /**
   * `<uuid8>_<filename>` — the key the import used, 1:1 with the old CDN path.
   * Never the bare basename: /portfolio holds four distinct photographs called
   * Web.jpg / WEB.jpg. `/film` picks its eight thumbnails out of the gallery by
   * this key; nothing else should need it.
   */
  assetKey: string | null;
  image: SanityImage | null;
  video: { mp4: SanityFile | null; webm: SanityFile | null } | null;
  poster: SanityImage | null;
}

export interface Gallery {
  _id: string;
  title: string;
  slug: string;
  media: MediaItem[];
}

export type VideoPlatform = "youtube" | "vimeo";

export interface FilmProject {
  _id: string;
  title: string;
  slug: string;
  platform: VideoPlatform;
  videoId: string;
  synopsis: string | null;
  episodeNumber: number | null;
  poster: SanityImage | null;
  /** The project's own stills gallery, if one is linked. */
  stills: { slug: string; title: string } | null;
  /** The series this is an episode of. Null on a standalone film. */
  series: { slug: string; title: string } | null;
}

export interface Series {
  _id: string;
  title: string;
  slug: string;
  logline: string | null;
  platform: VideoPlatform | null;
  videoId: string | null;
  poster: SanityImage | null;
  stills: { slug: string; title: string } | null;
  episodes: FilmProject[];
}

/** Everything `/film` needs: series with their episodes, plus one-off films. */
export interface FilmIndex {
  series: Series[];
  standalone: FilmProject[];
}

export interface About {
  title: string | null;
  /** Portable Text. Render with `@portabletext/react`. */
  bio: PortableTextBlock[] | null;
  email: string | null;
  instagramHandle: string | null;
  portrait: SanityImage | null;
}

export interface SiteSettings {
  title: string | null;
  description: string | null;
  logo: SanityImage | null;
  grainOverlay: SanityImage | null;
}
