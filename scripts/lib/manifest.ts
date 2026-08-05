/**
 * Shared manifest helpers for the asset pipeline.
 *
 * Everything keys on `assetKey` — `<uuid8>_<filename>`, the first 8 chars of the
 * CDN UUID prefixed to the basename. This is what is on disk, what
 * gallery-order.json lists, and what manifest-enriched.json records.
 *
 * Do NOT key on the basename. `/portfolio` carries four DISTINCT photographs
 * named Web.jpg, WEB.jpg, WEB.jpg, WEB.jpg; keyed by basename they collapse into
 * one, and on a case-insensitive filesystem even Web.jpg and WEB.jpg merge. That
 * is exactly how three portfolio images went missing once already.
 * `originalFilename` is for display only and is not unique.
 * See CLAUDE.md, "Files are keyed <uuid8>_<filename>".
 */

import { createHash } from "node:crypto";
import { existsSync, readFileSync } from "node:fs";
import path from "node:path";

/**
 * Walk up from cwd for the manifest rather than using `__dirname` /
 * `import.meta.dirname` — those two disagree depending on whether the runner
 * treats these files as CJS or ESM, and this repo has no `"type"` field.
 */
function findRoot(): string {
  let dir = process.cwd();
  for (let i = 0; i < 8; i += 1) {
    if (existsSync(path.join(dir, "manifest-enriched.json"))) return dir;
    const parent = path.dirname(dir);
    if (parent === dir) break;
    dir = parent;
  }
  throw new Error(
    "Could not locate manifest-enriched.json by walking up from " +
      `${process.cwd()}. Run these scripts from inside the repo.`,
  );
}

export const ROOT = findRoot();
export const ASSETS_DIR = path.join(ROOT, "assets");
export const VIDEO_DIR = path.join(ROOT, "assets-video");
export const MANIFEST_PATH = path.join(ROOT, "manifest-enriched.json");
export const GALLERY_ORDER_PATH = path.join(ROOT, "gallery-order.json");

/**
 * The header logo mark — a real 2500×2000 photograph of a phone displaying
 * "RION EZRA", NOT a grain texture (an earlier version of this pipeline skipped
 * it on that mistaken basis; see CLAUDE.md).
 *
 * It sits at index 0 of all 13 arrays in gallery-order.json because the header
 * precedes gallery content in the DOM. That is honest DOM order, so the order
 * file keeps it — but it is chrome on the 12 non-`home` pages and must be
 * dropped there, or every gallery opens with the logo. On `home` it is the real
 * content: the single homepage overlap photo, and the page's only image.
 */
export const HEADER_MARK_KEY = "78e68c0a_Website+GRAIN.jpg";

/** The one page where the header mark is content rather than chrome. */
export const HEADER_MARK_CONTENT_PAGE = "home";

/** Galleries surfaced in the top nav. The other 8 pages are film-project stills. */
export const TOP_LEVEL_PAGES = ["portfolio", "human", "film", "wtf", "home"] as const;

/** Pages that are film detail routes — their galleries hang off a filmProject doc. */
export const FILM_PROJECT_PAGES = [
  "247",
  "itrd",
  "intro",
  "insane",
  "eloise",
  "anticipation",
  "better",
  "imsrry",
] as const;

export type Orientation = "portrait" | "landscape" | "square";

export interface ManifestEntry {
  page: string;
  /** `<uuid8>_<filename>` — the on-disk name and the gallery-order.json key. */
  assetKey: string;
  /** The CDN basename. Display only — NOT unique, even within one page. */
  originalFilename: string;
  /** Full CDN UUID the assetKey prefix is taken from. */
  uuid: string;
  width: number;
  height: number;
  aspectRatio: number;
  orientation: Orientation;
  animated: boolean;
  format: string;
  bytes: number;
  sourceUrl: string;
}

/** A manifest entry resolved against what is actually on disk. */
export interface ResolvedAsset extends ManifestEntry {
  /** Stable key: `page/assetKey`. */
  key: string;
  /** Absolute path to the original download in assets/. */
  sourcePath: string;
  /** True for the 20 animated GIFs, which ship as video instead of image. */
  isVideo: boolean;
  /** Present only when isVideo — paths into assets-video/. */
  video?: {
    mp4: string;
    webm: string;
    poster: string;
  };
}

export function readManifest(): ManifestEntry[] {
  const raw = readFileSync(MANIFEST_PATH, "utf8");
  const entries = JSON.parse(raw) as ManifestEntry[];
  if (!Array.isArray(entries) || entries.length === 0) {
    throw new Error(`${MANIFEST_PATH} did not parse to a non-empty array`);
  }
  return entries;
}

/**
 * Rion's curated per-page order, recovered from the live DOM by
 * scripts/extract-order.sh.
 * `{ "portfolio": ["78e68c0a_Website+GRAIN.jpg", "ac37fbb5_Web.jpg", ...], ... }`
 *
 * This is the ordering authority. manifest-enriched.json is generated in this
 * same order by enrich-manifest.py, so the two agree — but if they ever diverge,
 * this file wins. Index 0 of every page is the header mark; see HEADER_MARK_KEY.
 */
export function readGalleryOrder(): Record<string, string[]> {
  if (!existsSync(GALLERY_ORDER_PATH)) {
    throw new Error(
      `${path.relative(ROOT, GALLERY_ORDER_PATH)} not found.\n` +
        "Generate it first:  ./scripts/extract-order.sh\n" +
        "Without it the galleries would upload in alphabetical order, not Rion's.",
    );
  }
  const order = JSON.parse(readFileSync(GALLERY_ORDER_PATH, "utf8")) as Record<string, string[]>;
  if (!order || typeof order !== "object" || Object.keys(order).length === 0) {
    throw new Error(`${path.relative(ROOT, GALLERY_ORDER_PATH)} did not parse to a non-empty object`);
  }
  return order;
}

export interface OrderedGallery {
  page: string;
  /** Assets in Rion's curated order. */
  assets: ResolvedAsset[];
  /**
   * assetKeys the live page shows but that are not in assets/. Should be empty:
   * the UUID keying fixed the case-collision that used to drop three portfolio
   * photographs here. Anything listed needs re-downloading before launch.
   */
  missingFromDisk: string[];
  /** Assets on disk the live page does not reference; appended after the rest. */
  notInLiveOrder: ResolvedAsset[];
  /** True when the leading header logo was stripped from this page. */
  headerMarkDropped: boolean;
}

/**
 * Joins resolved assets to the curated order, page by page, and strips the
 * header logo mark from every gallery except `home`.
 *
 * The strip has to happen on BOTH sides — the ordered sequence and the pool of
 * available assets — because the manifest carries a copy of the mark for all 13
 * pages. Removing it from the sequence alone would leave it unclaimed, and it
 * would reappear via `notInLiveOrder` at the END of every gallery instead of the
 * start. Same bug, different position.
 */
export function orderGalleries(
  assets: ResolvedAsset[],
  order: Record<string, string[]>,
): OrderedGallery[] {
  const byPage = new Map<string, ResolvedAsset[]>();
  for (const asset of assets) {
    const list = byPage.get(asset.page) ?? [];
    list.push(asset);
    byPage.set(asset.page, list);
  }

  const pages = [...new Set([...Object.keys(order), ...byPage.keys()])];

  return pages.map((page) => {
    const isContentPage = page === HEADER_MARK_CONTENT_PAGE;
    const rawSequence = order[page] ?? [];

    // Drop the mark by identity, not by blindly slicing index 0 — if the site
    // ever stops leading with the logo, a positional slice would silently eat a
    // real photograph instead.
    const headerMarkDropped = !isContentPage && rawSequence.includes(HEADER_MARK_KEY);
    const keep = (key: string) => isContentPage || key !== HEADER_MARK_KEY;

    const available = (byPage.get(page) ?? []).filter((asset) => keep(asset.assetKey));
    const byKey = new Map(available.map((asset) => [asset.assetKey, asset]));
    const sequence = rawSequence.filter(keep);

    const ordered: ResolvedAsset[] = [];
    const missingFromDisk: string[] = [];
    const claimed = new Set<string>();

    for (const assetKey of sequence) {
      const asset = byKey.get(assetKey);
      if (!asset) {
        // Only report it once, and only if nothing else already claimed the key.
        if (!claimed.has(assetKey)) missingFromDisk.push(assetKey);
        continue;
      }
      if (claimed.has(assetKey)) continue;
      claimed.add(assetKey);
      ordered.push(asset);
    }

    const notInLiveOrder = available.filter((asset) => !claimed.has(asset.assetKey));

    return {
      page,
      assets: [...ordered, ...notInLiveOrder],
      missingFromDisk,
      notInLiveOrder,
      headerMarkDropped,
    };
  });
}

/**
 * Strips exactly one trailing extension, matching the `${base%.*}` in
 * convert-gifs.sh. `2025.06.12_Stop+Motion.mp4.gif` becomes
 * `2025.06.12_Stop+Motion.mp4`, so its outputs are `...mp4.mp4` / `...mp4.webm`.
 */
export function stripExtension(filename: string): string {
  const dot = filename.lastIndexOf(".");
  return dot > 0 ? filename.slice(0, dot) : filename;
}

/**
 * Squarespace URL-encoded its filenames: `Eliose+3+%281%29.gif` is really
 * `Eliose 3 (1).gif`. Used for titles and default alt text.
 */
export function humanizeFilename(filename: string): string {
  let name = stripExtension(filename).replace(/\+/g, " ");
  try {
    name = decodeURIComponent(name);
  } catch {
    // Leave partially-encoded names as-is rather than throwing.
  }
  return name.replace(/[_-]+/g, " ").replace(/\s+/g, " ").trim();
}

/**
 * Sanity `_id`s allow [a-zA-Z0-9._-]. Slugify, then suffix a hash of the key.
 *
 * The hash is taken over `page/assetKey`, which is unique. Hashing the basename
 * would give the four portfolio Web.jpg/WEB.jpg photographs one shared `_id`, so
 * they would overwrite each other in the dataset — the download-time collision
 * reproduced inside the CMS.
 */
export function documentId(prefix: string, page: string, assetKey: string): string {
  const hash = createHash("sha1").update(`${page}/${assetKey}`).digest("hex").slice(0, 10);
  const slug = `${page}-${stripExtension(assetKey)}`
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 72);
  return `${prefix}-${slug}-${hash}`;
}

export function galleryId(page: string): string {
  return `gallery-${page.toLowerCase().replace(/[^a-z0-9]+/g, "-")}`;
}

/** The manifest records the real payload type, which often differs from the extension. */
export function contentTypeFor(format: string, filename: string): string {
  switch (format.toUpperCase()) {
    case "WEBP":
      return "image/webp";
    case "JPEG":
    case "JPG":
      return "image/jpeg";
    case "PNG":
      return "image/png";
    case "GIF":
      return "image/gif";
    default: {
      const ext = path.extname(filename).toLowerCase();
      if (ext === ".png") return "image/png";
      if (ext === ".webp") return "image/webp";
      if (ext === ".gif") return "image/gif";
      return "image/jpeg";
    }
  }
}

/**
 * Joins the manifest to the filesystem: original path for stills, and the
 * mp4/webm/poster triple from assets-video/ for the animated GIFs.
 */
export function resolveAssets(entries: ManifestEntry[]): ResolvedAsset[] {
  // No filename filter here. The header mark is a real asset and must upload —
  // it is the homepage hero. It is excluded per-gallery in orderGalleries().
  return entries.map((entry) => {
    const resolved: ResolvedAsset = {
      ...entry,
      key: `${entry.page}/${entry.assetKey}`,
      sourcePath: path.join(ASSETS_DIR, entry.page, entry.assetKey),
      isVideo: entry.animated,
    };
    if (entry.animated) {
      // convert-gifs.sh runs over the ORIGINAL basenames, so assets-video/ is
      // named from originalFilename, not assetKey. Verified unique across all 20
      // animated GIFs (19 film, 1 portfolio), case-insensitively. If a future GIF
      // introduces a basename clash, re-key convert-gifs.sh on assetKey too.
      const base = stripExtension(entry.originalFilename);
      resolved.video = {
        mp4: path.join(VIDEO_DIR, entry.page, `${base}.mp4`),
        webm: path.join(VIDEO_DIR, entry.page, `${base}.webm`),
        poster: path.join(VIDEO_DIR, entry.page, `${base}-poster.jpg`),
      };
    }
    return resolved;
  });
}

/** Every file the asset needs on disk, for existence checks. */
export function requiredPaths(asset: ResolvedAsset): string[] {
  if (asset.isVideo && asset.video) {
    return [asset.video.mp4, asset.video.webm, asset.video.poster];
  }
  return [asset.sourcePath];
}

export function missingPaths(asset: ResolvedAsset): string[] {
  return requiredPaths(asset).filter((p) => !existsSync(p));
}

export function formatBytes(bytes: number): string {
  if (bytes >= 1024 ** 3) return `${(bytes / 1024 ** 3).toFixed(2)} GB`;
  if (bytes >= 1024 ** 2) return `${(bytes / 1024 ** 2).toFixed(2)} MB`;
  if (bytes >= 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${bytes} B`;
}

/** Minimal `--flag` / `--flag=value` parser; no dependency needed for two scripts. */
export function parseArgs(argv: string[]): Map<string, string> {
  const args = new Map<string, string>();
  for (const raw of argv) {
    if (!raw.startsWith("--")) continue;
    const eq = raw.indexOf("=");
    if (eq === -1) args.set(raw.slice(2), "true");
    else args.set(raw.slice(2, eq), raw.slice(eq + 1));
  }
  return args;
}
