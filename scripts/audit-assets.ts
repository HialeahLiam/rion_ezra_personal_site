/**
 * Flags assets that need a human decision before they go live, as a checklist
 * for Rion.
 *
 *   npx tsx scripts/audit-assets.ts
 *   npx tsx scripts/audit-assets.ts --out=asset-audit.md
 *   npx tsx scripts/audit-assets.ts --json
 *
 * Two checks:
 *
 *   1. UNDER 1500px WIDE — mostly screenshots Rion used as source material.
 *      They will look soft full-bleed on a 2500w-max site. Per CLAUDE.md these
 *      get flagged, never upscaled. Animated GIFs are excluded: they ship as
 *      video and are judged on file size instead.
 *
 *   2. OVER 5MB AFTER CONVERSION — measured post-convert-gifs.sh, so a GIF is
 *      judged by its mp4 + webm, not by the original. A still over 5MB is a
 *      re-export candidate.
 *
 * Flags:
 *   --min-width=N     default 1500
 *   --max-bytes=N     default 5242880 (5 MB)
 *   --out=FILE        write the markdown checklist to FILE as well as stdout
 *   --json            emit machine-readable JSON instead of markdown
 */

import { statSync, writeFileSync } from "node:fs";
import path from "node:path";

import {
  formatBytes,
  missingPaths,
  orderGalleries,
  parseArgs,
  readGalleryOrder,
  readManifest,
  resolveAssets,
  GALLERY_ORDER_PATH,
  ROOT,
  SKIP_FILENAMES,
  type ResolvedAsset,
} from "./lib/manifest";
import { existsSync } from "node:fs";

const DEFAULT_MIN_WIDTH = 1500;
const DEFAULT_MAX_BYTES = 5 * 1024 * 1024;

interface Finding {
  page: string;
  filename: string;
  kind: "image" | "video";
  width: number;
  height: number;
  /** Bytes as they will actually ship: mp4 + webm for video, original for stills. */
  shippedBytes: number;
  /** Original bytes from the manifest, for the conversion delta. */
  originalBytes: number;
  /** True when a GIF has not been converted yet, so shippedBytes is the original. */
  unconverted: boolean;
  detail: string;
}

/** Size as shipped: converted video counts mp4 + webm, stills count the original. */
function shippedBytes(asset: ResolvedAsset): { bytes: number; unconverted: boolean } {
  try {
    if (asset.isVideo && asset.video) {
      return {
        bytes: statSync(asset.video.mp4).size + statSync(asset.video.webm).size,
        unconverted: false,
      };
    }
    return { bytes: statSync(asset.sourcePath).size, unconverted: false };
  } catch {
    // Nothing on disk to measure — fall back to the manifest and say so.
    return { bytes: asset.bytes, unconverted: asset.isVideo };
  }
}

function main() {
  const args = parseArgs(process.argv.slice(2));
  const minWidth = Number(args.get("min-width") ?? DEFAULT_MIN_WIDTH);
  const maxBytes = Number(args.get("max-bytes") ?? DEFAULT_MAX_BYTES);
  const asJson = args.get("json") === "true";
  const outPath = args.get("out");

  const manifest = readManifest();
  const assets = resolveAssets(manifest);
  const skipped = manifest.length - assets.length;

  const unconverted = assets.filter((a) => a.isVideo && missingPaths(a).length > 0);

  // A page that appears in the manifest but has nothing left after the grain
  // texture is skipped has no usable imagery at all — worth surfacing loudly.
  const pagesInManifest = new Set(manifest.map((entry) => entry.page));
  const pagesWithAssets = new Set(assets.map((asset) => asset.page));
  const emptyPages = [...pagesInManifest].filter((page) => !pagesWithAssets.has(page)).sort();

  // Images the live site shows that never made it into assets/. The known case
  // is portfolio's Web.jpg / WEB.jpg — two distinct images whose names collide
  // on a case-insensitive filesystem, so one silently overwrote the other.
  const notDownloaded: Array<{ page: string; filename: string }> = [];
  if (existsSync(GALLERY_ORDER_PATH)) {
    for (const gallery of orderGalleries(assets, readGalleryOrder())) {
      for (const filename of gallery.missingFromDisk) {
        notDownloaded.push({ page: gallery.page, filename });
      }
    }
  }

  const lowRes: Finding[] = [];
  const oversized: Finding[] = [];

  for (const asset of assets) {
    const shipped = shippedBytes(asset);
    const kind = asset.isVideo ? ("video" as const) : ("image" as const);
    const base = {
      page: asset.page,
      filename: asset.filename,
      kind,
      width: asset.width,
      height: asset.height,
      shippedBytes: shipped.bytes,
      originalBytes: asset.bytes,
      unconverted: shipped.unconverted,
    };

    // Low-res is a stills problem. A 400x225 GIF is a motion loop, not a photo.
    if (!asset.isVideo && asset.width < minWidth) {
      lowRes.push({
        ...base,
        detail: `${Math.round((asset.width / 2500) * 100)}% of the 2500w target`,
      });
    }

    if (shipped.bytes > maxBytes) {
      let detail = formatBytes(shipped.bytes);
      if (shipped.unconverted) {
        detail += " — NOT YET CONVERTED";
      } else if (asset.isVideo && asset.bytes > 0) {
        detail += ` (was ${formatBytes(asset.bytes)} as GIF, −${Math.round((1 - shipped.bytes / asset.bytes) * 100)}%)`;
      }
      oversized.push({ ...base, detail });
    }
  }

  lowRes.sort((a, b) => a.width - b.width);
  oversized.sort((a, b) => b.shippedBytes - a.shippedBytes);

  if (asJson) {
    console.log(
      JSON.stringify(
        {
          minWidth,
          maxBytes,
          scanned: assets.length,
          skipped,
          unconverted: unconverted.length,
          emptyPages,
          notDownloaded,
          lowRes,
          oversized,
        },
        null,
        2,
      ),
    );
    return;
  }

  const md = renderMarkdown({
    assets,
    lowRes,
    oversized,
    minWidth,
    maxBytes,
    skipped,
    unconverted,
    emptyPages,
    notDownloaded,
  });
  console.log(md);
  if (outPath) {
    const target = path.isAbsolute(outPath) ? outPath : path.join(ROOT, outPath);
    writeFileSync(target, md);
    console.error(`\nWrote ${path.relative(ROOT, target)}`);
  }
}

function renderMarkdown(input: {
  assets: ResolvedAsset[];
  lowRes: Finding[];
  oversized: Finding[];
  minWidth: number;
  maxBytes: number;
  skipped: number;
  unconverted: ResolvedAsset[];
  emptyPages: string[];
  notDownloaded: Array<{ page: string; filename: string }>;
}): string {
  const { assets, lowRes, oversized, minWidth, maxBytes, skipped, unconverted, emptyPages, notDownloaded } =
    input;
  const videoCount = assets.filter((a) => a.isVideo).length;
  const lines: string[] = [];

  lines.push("# Asset audit — rionezra.com");
  lines.push("");
  lines.push(`Generated ${new Date().toISOString().slice(0, 10)} from \`manifest-enriched.json\`.`);
  lines.push("");
  lines.push(
    `Scanned **${assets.length}** assets across **${new Set(assets.map((a) => a.page)).size}** pages ` +
      `(${videoCount} animated GIFs measured as converted video). ` +
      `${skipped} entr${skipped === 1 ? "y" : "ies"} skipped: ${[...SKIP_FILENAMES].join(", ")} — ` +
      "site-wide grain texture, handled in CSS.",
  );
  lines.push("");

  if (unconverted.length > 0) {
    lines.push(
      `> ⚠️ ${unconverted.length} animated GIF(s) have no mp4/webm yet, so their sizes below are ` +
        "the unconverted originals. Run `./scripts/convert-gifs.sh` and re-run this audit.",
    );
    lines.push("");
  }

  if (emptyPages.length > 0) {
    lines.push(
      `> 🚨 **${emptyPages.map((p) => `\`${p}\``).join(", ")} h${emptyPages.length === 1 ? "as" : "ave"} ` +
        "no usable imagery.** Every asset downloaded for these pages was the grain texture, " +
        "which means the real image was never captured from the live site. Re-download before launch.",
    );
    lines.push("");
  }

  if (notDownloaded.length > 0) {
    lines.push(
      `> 🚨 **${notDownloaded.length} image(s) on the live site were never downloaded.** ` +
        "See section 0 — these are missing from the rebuild entirely, not merely soft or heavy.",
    );
    lines.push("");
  }

  lines.push("---");
  lines.push("");

  // --- never downloaded ---
  if (notDownloaded.length > 0) {
    lines.push(`## 0. Missing from the rebuild (${notDownloaded.length})`);
    lines.push("");
    lines.push(
      "The live page references these, but they are not in `assets/`. Filenames that differ " +
        "only by capitalisation collide on a case-insensitive filesystem (macOS default), so " +
        "the second download silently overwrote the first. **These galleries will be short " +
        "until the files are re-downloaded under distinct names.**",
    );
    lines.push("");
    lines.push("| | Page | File |");
    lines.push("|---|---|---|");
    for (const item of notDownloaded) {
      lines.push(`| ☐ | \`${item.page}\` | \`${item.filename}\` |`);
    }
    lines.push("");
  }

  // --- low resolution ---
  lines.push(`## 1. Softer than the rest — under ${minWidth}px wide (${lowRes.length})`);
  lines.push("");
  if (lowRes.length === 0) {
    lines.push("None. ✅");
  } else {
    lines.push(
      "These are mostly screenshots used as source material. At full-bleed on a 2500px-wide " +
        "layout they will read as noticeably soft next to everything around them. " +
        "**Do not upscale** — the options are a higher-res original from Rion, or accepting the softness.",
    );
    lines.push("");
    lines.push("| | Page | File | Size | Note |");
    lines.push("|---|---|---|---|---|");
    for (const f of lowRes) {
      lines.push(`| ☐ | \`${f.page}\` | \`${f.filename}\` | ${f.width}×${f.height} | ${f.detail} |`);
    }
    lines.push("");
    lines.push("**Ask Rion:** is there a higher-resolution original for any of these?");
  }
  lines.push("");

  // --- oversized ---
  lines.push(`## 2. Heavy — over ${formatBytes(maxBytes)} as shipped (${oversized.length})`);
  lines.push("");
  if (oversized.length === 0) {
    lines.push("None. ✅ Everything is under the budget after conversion.");
  } else {
    lines.push(
      "Measured after GIF→video conversion, so these are real payload sizes. " +
        "Each one is a re-export candidate before launch.",
    );
    lines.push("");
    lines.push("| | Page | File | Type | Shipped | Note |");
    lines.push("|---|---|---|---|---|---|");
    for (const f of oversized) {
      const note = f.kind === "video" ? "re-encode at a higher CRF" : "re-export at 2500w / higher compression";
      lines.push(
        `| ☐ | \`${f.page}\` | \`${f.filename}\` | ${f.kind} | ${f.detail} | ${note} |`,
      );
    }
  }
  lines.push("");

  // --- footer notes that need a human, not a script ---
  lines.push("---");
  lines.push("");
  lines.push("## Also needs Rion's sign-off");
  lines.push("");
  lines.push(
    "- ☐ **Typo in the `/247` copy:** \"treacherous criminal udnerwolrd\" → \"underworld\". " +
      "Fixed in the port; confirm Rion is happy with the correction.",
  );
  lines.push(
    "- ☐ **Alt text.** Every `mediaItem` is seeded with alt text derived from its filename. " +
      "That is a placeholder, not a description — it needs a real pass in the Studio.",
  );
  lines.push(
    "- ☐ **Gallery order.** Galleries are seeded from `gallery-order.json`, recovered from the " +
      "live site's DOM order — not from the manifest, which is alphabetical. Worth a page-by-page " +
      "confirmation that the recovered sequence matches what Rion intended.",
  );

  lines.push("");
  return lines.join("\n");
}

main();
