/**
 * Shared manifest helpers for the asset pipeline.
 *
 * Everything in the pipeline keys assets on `page + filename`, never filename
 * alone — ten filenames appear on more than one page and `Website+GRAIN.jpg`
 * has two byte-distinct versions. Keying on filename would silently collapse
 * them. See CLAUDE.md, "Duplicate filenames across pages".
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
 * Site-wide grain overlay texture, not a portfolio photo. It appears once per
 * page (13 entries) and is handled in CSS, not the CMS.
 */
export const SKIP_FILENAMES = new Set(["Website+GRAIN.jpg"]);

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
  filename: string;
  width: number;
  height: number;
  aspectRatio: number;
  orientation: Orientation;
  animated: boolean;
  format: string;
  bytes: number;
}

/** A manifest entry resolved against what is actually on disk. */
export interface ResolvedAsset extends ManifestEntry {
  /** Stable key: `page/filename`. */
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
 * scripts/extract-order.sh. `{ "portfolio": ["Web.jpg", ...], ... }`
 *
 * This — not the manifest — is the ordering authority. The downloader ran
 * `sort -u` over the image URLs, so manifest-enriched.json is alphabetical and
 * carries no sequence information. It supplies dimensions and aspect ratios
 * only. Ordering a gallery from the manifest would scramble it.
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
   * Filenames the live page shows but that never made it into assets/. The
   * known case is portfolio's `Web.jpg` / `WEB.jpg`: two distinct images whose
   * names collide on a case-insensitive filesystem, so one overwrote the other
   * at download time. These cannot be uploaded — they need re-downloading.
   */
  missingFromDisk: string[];
  /** Assets on disk the live page does not reference; appended after the rest. */
  notInLiveOrder: ResolvedAsset[];
}

/** Joins resolved assets to the curated order, page by page. */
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
    const available = byPage.get(page) ?? [];
    const byFilename = new Map(available.map((asset) => [asset.filename, asset]));
    const sequence = (order[page] ?? []).filter((name) => !SKIP_FILENAMES.has(name));

    const ordered: ResolvedAsset[] = [];
    const missingFromDisk: string[] = [];
    const claimed = new Set<string>();

    for (const filename of sequence) {
      const asset = byFilename.get(filename);
      if (!asset) {
        // Only report it once, and only if nothing else already claimed the name.
        if (!claimed.has(filename)) missingFromDisk.push(filename);
        continue;
      }
      if (claimed.has(filename)) continue;
      claimed.add(filename);
      ordered.push(asset);
    }

    const notInLiveOrder = available.filter((asset) => !claimed.has(asset.filename));

    return {
      page,
      assets: [...ordered, ...notInLiveOrder],
      missingFromDisk,
      notInLiveOrder,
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

/** Sanity `_id`s allow [a-zA-Z0-9._-]. Slugify, then suffix a hash of the key. */
export function documentId(prefix: string, page: string, filename: string): string {
  const hash = createHash("sha1").update(`${page}/${filename}`).digest("hex").slice(0, 10);
  const slug = `${page}-${stripExtension(filename)}`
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
  return entries
    .filter((entry) => !SKIP_FILENAMES.has(entry.filename))
    .map((entry) => {
      const base = stripExtension(entry.filename);
      const resolved: ResolvedAsset = {
        ...entry,
        key: `${entry.page}/${entry.filename}`,
        sourcePath: path.join(ASSETS_DIR, entry.page, entry.filename),
        isVideo: entry.animated,
      };
      if (entry.animated) {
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
