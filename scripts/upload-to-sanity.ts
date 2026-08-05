/**
 * Uploads every downloaded asset to Sanity and wires up mediaItem + gallery
 * documents, with aspectRatio prefilled from manifest-enriched.json.
 *
 *   ./scripts/extract-order.sh                  # required first — see below
 *   npx tsx scripts/upload-to-sanity.ts --dry-run
 *   npx tsx scripts/upload-to-sanity.ts
 *
 * TWO SOURCES, TWO JOBS — do not conflate them:
 *   manifest-enriched.json  dimensions, aspectRatio, orientation, animated flag.
 *   gallery-order.json      Rion's curated per-page order, recovered from the
 *                           live DOM by scripts/extract-order.sh. This is the
 *                           ordering authority. Ordering galleries from the
 *                           manifest instead would risk scrambling all 13.
 *
 * THE HEADER MARK: gallery-order.json lists 78e68c0a_Website+GRAIN.jpg at index 0
 * of all 13 pages, because the header logo precedes gallery content in the DOM.
 * orderGalleries() strips it from the 12 non-`home` galleries and keeps it on
 * `home`, where it is the actual homepage overlap photo. It is NOT a grain
 * texture and it does upload — an earlier version of this script skipped it
 * entirely, which left the homepage with no imagery at all.
 *
 * Requires (never hardcode these):
 *   SANITY_PROJECT_ID     also accepts NEXT_PUBLIC_SANITY_PROJECT_ID / SANITY_STUDIO_PROJECT_ID
 *   SANITY_DATASET        default "production"
 *   SANITY_WRITE_TOKEN    a token with write access; also accepts SANITY_API_TOKEN
 *   SANITY_API_VERSION    default pinned below
 *
 * Flags:
 *   --dry-run             resolve and report, upload nothing, write nothing
 *   --pages=a,b,c         restrict to these manifest pages
 *   --limit=N             process only the first N assets (smoke tests)
 *   --concurrency=N       parallel uploads, default 4
 *   --force-order         reset gallery item order to manifest order (see below)
 *
 * IDEMPOTENCY — safe to re-run:
 *   - Document _ids are derived from `page + assetKey`, so a re-run targets the
 *     same documents instead of creating new ones. Never key on the basename:
 *     filenames repeat across pages, and /portfolio alone has four distinct
 *     photographs named Web.jpg / WEB.jpg that would collapse into one document.
 *   - Binaries are deduped three ways: a local ledger at
 *     scripts/.upload-state.json, then a sha1hash lookup against the dataset,
 *     then Sanity's own hash dedupe. Deleting the ledger costs a query, not a
 *     re-upload of 579 MB.
 *   - Manifest-derived fields are `set` on every run; human-editable fields
 *     (alt) are `setIfMissing` so edits in the Studio survive.
 *   - Gallery items are merged, not replaced: existing order is preserved and
 *     only new items are appended. Rion's left-to-right sequence is curated and
 *     a re-run must not reshuffle it. `--force-order` opts into a full reset.
 *
 * ANIMATED GIFS: the 20 animated GIFs (19 on /film, 1 on /portfolio, ~102 MB)
 * are not uploaded as GIFs. Run scripts/convert-gifs.sh first; this script then
 * uploads the mp4 + webm + poster frame from assets-video/ and marks the
 * mediaItem as kind "video".
 *
 * SCHEMA FIELD NAMES: collected in MEDIA_FIELDS / GALLERY_FIELDS below and
 * verified against sanity/schemaTypes/{mediaItem,gallery}.ts. If the schema
 * changes, edit those two objects rather than hunting through the file. Note
 * `mediaItem.source` and `mediaItem.video` are objects, and the gallery's array
 * is `media` — an earlier draft wrote flat `sourcePage` and an `items` array,
 * which the Studio silently ignored, so galleries rendered empty.
 */

import { createHash } from "node:crypto";
import { createReadStream, existsSync, readFileSync, statSync, writeFileSync } from "node:fs";
import path from "node:path";

import { createClient, type SanityClient } from "@sanity/client";

import {
  FILM_PROJECT_PAGES,
  HEADER_MARK_KEY,
  TOP_LEVEL_PAGES,
  documentId,
  formatBytes,
  galleryId,
  humanizeFilename,
  missingPaths,
  orderGalleries,
  parseArgs,
  readGalleryOrder,
  readManifest,
  resolveAssets,
  contentTypeFor,
  ROOT,
  type OrderedGallery,
  type ResolvedAsset,
} from "./lib/manifest";

const API_VERSION = process.env.SANITY_API_VERSION ?? "2024-10-01";
const LEDGER_PATH = path.join(ROOT, "scripts", ".upload-state.json");
const MUTATION_BATCH_SIZE = 40;

/**
 * Field names on the `mediaItem` document, matched against
 * sanity/schemaTypes/mediaItem.ts. `source` and `video` are OBJECTS in the
 * schema, not flat fields — writing sourcePage/videoMp4 puts the data somewhere
 * the Studio cannot see.
 */
const MEDIA_FIELDS = {
  type: "mediaItem",
  alt: "alt",
  kind: "kind",
  aspectRatio: "aspectRatio",
  image: "image",
  poster: "poster",
  video: "video",
  source: "source",
} as const;

/** Field names on the `gallery` document, per sanity/schemaTypes/gallery.ts. */
const GALLERY_FIELDS = {
  type: "gallery",
  title: "title",
  slug: "slug",
  media: "media",
} as const;

/**
 * Fields an earlier version of this script wrote that the schema never defined.
 * The Studio flags unknown fields on every document that carries them, so they
 * are unset on each run rather than left to rot. Safe to delete this once the
 * dataset has been through one clean pass.
 */
const LEGACY_MEDIA_FIELDS = [
  "title",
  "width",
  "height",
  "orientation",
  "videoMp4",
  "videoWebm",
  "sourcePage",
  "sourceFilename",
];
const LEGACY_GALLERY_FIELDS = ["items"];

const GALLERY_TITLES: Record<string, string> = {
  portfolio: "Portfolio",
  human: "Human",
  film: "Film",
  wtf: "WTF",
  home: "Home",
  "247": "24/7 — Stills",
  itrd: "Into The Rabbit Den — Stills",
  intro: "Intro (Ep 1) — Stills",
  insane: "Insane (Ep 2) — Stills",
  eloise: "Eloise (Ep 3) — Stills",
  anticipation: "Anticipation (Ep 4) — Stills",
  better: "Better (Ep 5) — Stills",
  imsrry: "I'm Sorry I'm Sorry — Stills",
};

type AssetKind = "image" | "file";

/** page/assetKey -> { role -> sanity asset _id } */
type Ledger = Record<string, Record<string, string>>;

interface UploadPlanItem {
  role: "image" | "mp4" | "webm" | "poster";
  kind: AssetKind;
  filePath: string;
  contentType: string;
}

// ---------------------------------------------------------------------------
// Environment
// ---------------------------------------------------------------------------

function requireEnv(dryRun: boolean) {
  const projectId =
    process.env.SANITY_PROJECT_ID ??
    process.env.NEXT_PUBLIC_SANITY_PROJECT_ID ??
    process.env.SANITY_STUDIO_PROJECT_ID;
  const dataset =
    process.env.SANITY_DATASET ??
    process.env.NEXT_PUBLIC_SANITY_DATASET ??
    process.env.SANITY_STUDIO_DATASET ??
    "production";
  const token = process.env.SANITY_WRITE_TOKEN ?? process.env.SANITY_API_TOKEN;

  if (dryRun) return { projectId, dataset, token };

  const missing: string[] = [];
  if (!projectId) missing.push("SANITY_PROJECT_ID");
  if (!token) missing.push("SANITY_WRITE_TOKEN");
  if (missing.length > 0) {
    throw new Error(
      `Missing required env var(s): ${missing.join(", ")}.\n` +
        "Set them in your shell or a .env file (.env* is gitignored), e.g.\n" +
        "  export SANITY_PROJECT_ID=xxxxxxxx\n" +
        "  export SANITY_WRITE_TOKEN=sk...\n" +
        "Re-run with --dry-run to preview without credentials.",
    );
  }
  return { projectId: projectId!, dataset, token: token! };
}

// ---------------------------------------------------------------------------
// Ledger
// ---------------------------------------------------------------------------

function readLedger(): Ledger {
  if (!existsSync(LEDGER_PATH)) return {};
  try {
    return JSON.parse(readFileSync(LEDGER_PATH, "utf8")) as Ledger;
  } catch {
    console.warn(`  ! ${path.basename(LEDGER_PATH)} was unreadable; starting fresh`);
    return {};
  }
}

function writeLedger(ledger: Ledger) {
  writeFileSync(LEDGER_PATH, `${JSON.stringify(ledger, null, 2)}\n`);
}

// ---------------------------------------------------------------------------
// Asset upload
// ---------------------------------------------------------------------------

function sha1OfFile(filePath: string): Promise<string> {
  return new Promise((resolve, reject) => {
    const hash = createHash("sha1");
    createReadStream(filePath)
      .on("data", (chunk) => hash.update(chunk))
      .on("error", reject)
      .on("end", () => resolve(hash.digest("hex")));
  });
}

/**
 * Returns a Sanity asset _id for `filePath`, uploading only if the dataset does
 * not already hold a byte-identical asset.
 */
async function ensureAsset(
  client: SanityClient,
  ledger: Ledger,
  assetKey: string,
  item: UploadPlanItem,
): Promise<{ id: string; uploaded: boolean; bytes: number }> {
  const bytes = statSync(item.filePath).size;
  const cached = ledger[assetKey]?.[item.role];

  if (cached) {
    const stillThere = await client.fetch<string | null>(`*[_id == $id][0]._id`, { id: cached });
    if (stillThere) return { id: cached, uploaded: false, bytes };
    console.warn(`  ! ledger pointed at a deleted asset (${cached}); re-resolving`);
  }

  const docType = item.kind === "image" ? "sanity.imageAsset" : "sanity.fileAsset";
  const hash = await sha1OfFile(item.filePath);
  const existing = await client.fetch<string | null>(
    `*[_type == $docType && sha1hash == $hash][0]._id`,
    { docType, hash },
  );
  if (existing) return { id: existing, uploaded: false, bytes };

  const uploaded = await client.assets.upload(item.kind, createReadStream(item.filePath), {
    filename: path.basename(item.filePath),
    contentType: item.contentType,
  });
  return { id: uploaded._id, uploaded: true, bytes };
}

function uploadPlanFor(asset: ResolvedAsset): UploadPlanItem[] {
  if (asset.isVideo && asset.video) {
    return [
      { role: "mp4", kind: "file", filePath: asset.video.mp4, contentType: "video/mp4" },
      { role: "webm", kind: "file", filePath: asset.video.webm, contentType: "video/webm" },
      { role: "poster", kind: "image", filePath: asset.video.poster, contentType: "image/jpeg" },
    ];
  }
  return [
    {
      role: "image",
      kind: "image",
      filePath: asset.sourcePath,
      contentType: contentTypeFor(asset.format, asset.originalFilename),
    },
  ];
}

// ---------------------------------------------------------------------------
// Document shaping
// ---------------------------------------------------------------------------

function imageRef(assetId: string) {
  return { _type: "image", asset: { _type: "reference", _ref: assetId } };
}

function fileRef(assetId: string) {
  return { _type: "file", asset: { _type: "reference", _ref: assetId } };
}

/**
 * Splits mediaItem fields into `set` (derived from the manifest, authoritative
 * on every run) and `setIfMissing` (human-editable, must survive a re-run).
 */
function mediaItemFields(asset: ResolvedAsset, assetIds: Record<string, string>) {
  const F = MEDIA_FIELDS;
  // Title/alt read better from the CDN basename than from the uuid-prefixed key.
  const title = humanizeFilename(asset.originalFilename);

  const set: Record<string, unknown> = {
    [F.kind]: asset.isVideo ? "video" : "image",
    [F.aspectRatio]: asset.aspectRatio,
    // Collapsed "Where this came from" fieldset. assetKey, not the basename —
    // it is what identifies the file on disk and in gallery-order.json.
    [F.source]: { page: asset.page, filename: asset.assetKey },
  };

  if (asset.isVideo) {
    set[F.video] = { mp4: fileRef(assetIds.mp4), webm: fileRef(assetIds.webm) };
    set[F.poster] = imageRef(assetIds.poster);
  } else {
    set[F.image] = imageRef(assetIds.image);
  }

  // alt is required by the schema but is Rion's to write — seed it, never overwrite.
  const setIfMissing: Record<string, unknown> = {
    [F.alt]: title,
  };

  return { set, setIfMissing };
}

// ---------------------------------------------------------------------------
// Main
// ---------------------------------------------------------------------------

async function main() {
  const args = parseArgs(process.argv.slice(2));
  const dryRun = args.get("dry-run") === "true";
  const forceOrder = args.get("force-order") === "true";
  const concurrency = Math.max(1, Number(args.get("concurrency") ?? 4));
  const limit = args.has("limit") ? Number(args.get("limit")) : Infinity;
  const pageFilter = args.has("pages")
    ? new Set(args.get("pages")!.split(",").map((p) => p.trim()).filter(Boolean))
    : null;

  const env = requireEnv(dryRun);

  // Dimensions come from the manifest; sequence comes from the live DOM.
  const resolved = resolveAssets(readManifest());
  let galleries = orderGalleries(resolved, readGalleryOrder()).filter((g) => g.assets.length > 0);
  if (pageFilter) galleries = galleries.filter((g) => pageFilter.has(g.page));

  // Flatten in gallery order so uploads and documents share one ordered list.
  let assets = galleries.flatMap((g) => g.assets);
  if (Number.isFinite(limit)) {
    assets = assets.slice(0, limit);
    const kept = new Set(assets.map((a) => a.key));
    galleries = galleries
      .map((g) => ({ ...g, assets: g.assets.filter((a) => kept.has(a.key)) }))
      .filter((g) => g.assets.length > 0);
  }

  const pages = galleries.map((g) => g.page);
  const videoCount = assets.filter((a) => a.isVideo).length;

  console.log("rionezra — Sanity asset upload");
  console.log(`  project    ${env.projectId ?? "(unset — dry run)"}`);
  console.log(`  dataset    ${env.dataset}`);
  console.log(`  mode       ${dryRun ? "DRY RUN — nothing will be written" : "LIVE"}`);
  console.log(`  assets     ${assets.length} (${videoCount} as video, rest as image)`);
  console.log(`  order      gallery-order.json (live DOM), not the manifest`);
  console.log(`  galleries  ${pages.length} — ${pages.join(", ")}`);
  console.log("");

  // The live page references an image that is not in assets/. Known case:
  // portfolio's Web.jpg / WEB.jpg collide on a case-insensitive filesystem.
  const orderGaps = galleries.filter((g) => g.missingFromDisk.length > 0);
  if (orderGaps.length > 0) {
    console.warn("Referenced by the live site but absent from assets/ — these cannot be uploaded:");
    for (const g of orderGaps) {
      for (const filename of g.missingFromDisk) {
        console.warn(`  ${g.page}/${filename}`);
      }
    }
    console.warn("  Re-download them before launch; the gallery will be short by that many.\n");
  }

  const unordered = galleries.filter((g) => g.notInLiveOrder.length > 0);
  if (unordered.length > 0) {
    console.warn("On disk but not referenced by the live page — appended after the curated run:");
    for (const g of unordered) {
      console.warn(`  ${g.page}: ${g.notInLiveOrder.map((a) => a.assetKey).join(", ")}`);
    }
    console.warn("");
  }

  // Fail fast on anything the pipeline expects but cannot find on disk.
  const incomplete = assets
    .map((asset) => ({ asset, missing: missingPaths(asset) }))
    .filter((row) => row.missing.length > 0);

  if (incomplete.length > 0) {
    console.error(`Missing ${incomplete.length} file(s) on disk:\n`);
    for (const { asset, missing } of incomplete.slice(0, 25)) {
      for (const file of missing) {
        console.error(`  ${asset.key}  ->  ${path.relative(ROOT, file)}`);
      }
    }
    if (incomplete.length > 25) console.error(`  ... and ${incomplete.length - 25} more`);
    if (incomplete.some((row) => row.asset.isVideo)) {
      console.error("\nAnimated GIFs need their mp4/webm/poster first:  ./scripts/convert-gifs.sh");
    }
    process.exitCode = 1;
    return;
  }

  if (dryRun) {
    reportDryRun(galleries);
    return;
  }

  const client = createClient({
    projectId: env.projectId!,
    dataset: env.dataset,
    token: env.token!,
    apiVersion: API_VERSION,
    useCdn: false,
  });

  const ledger = readLedger();
  /** page/filename -> { role -> sanity asset _id }, for the document pass. */
  const assetIdsByKey = new Map<string, Record<string, string>>();
  let uploadedCount = 0;
  let uploadedBytes = 0;
  let reusedCount = 0;
  const failures: Array<{ key: string; error: string }> = [];

  // --- 1. binaries -------------------------------------------------------
  console.log("Uploading binaries...");
  let processed = 0;
  await runPool(assets, concurrency, async (asset) => {
    try {
      const ids: Record<string, string> = {};
      for (const item of uploadPlanFor(asset)) {
        const result = await ensureAsset(client, ledger, asset.key, item);
        ids[item.role] = result.id;
        if (result.uploaded) {
          uploadedCount += 1;
          uploadedBytes += result.bytes;
        } else {
          reusedCount += 1;
        }
      }
      ledger[asset.key] = { ...ledger[asset.key], ...ids };
      assetIdsByKey.set(asset.key, ids);
    } catch (error) {
      failures.push({ key: asset.key, error: error instanceof Error ? error.message : String(error) });
    } finally {
      processed += 1;
      if (processed % 10 === 0 || processed === assets.length) {
        console.log(`  ${processed}/${assets.length}  (+${uploadedCount} new, ${reusedCount} reused)`);
      }
      // Persist as we go so an interrupted run does not re-upload from zero.
      if (processed % 20 === 0) writeLedger(ledger);
    }
  });
  writeLedger(ledger);

  if (failures.length > 0) {
    console.error(`\n${failures.length} asset(s) failed to upload:`);
    for (const f of failures) console.error(`  ${f.key}: ${f.error}`);
    console.error("\nDocuments were not written. Fix the above and re-run — completed uploads are cached.");
    process.exitCode = 1;
    return;
  }

  console.log(`  uploaded ${uploadedCount} file(s), ${formatBytes(uploadedBytes)}; reused ${reusedCount}\n`);

  // --- 2. mediaItem documents -------------------------------------------
  console.log("Writing mediaItem documents...");
  for (let i = 0; i < assets.length; i += MUTATION_BATCH_SIZE) {
    const batch = assets.slice(i, i + MUTATION_BATCH_SIZE);
    let tx = client.transaction();
    for (const asset of batch) {
      const ids = assetIdsByKey.get(asset.key)!;
      const id = documentId("mediaItem", asset.page, asset.assetKey);
      const { set, setIfMissing } = mediaItemFields(asset, ids);
      tx = tx
        .createIfNotExists({ _id: id, _type: MEDIA_FIELDS.type })
        .patch(id, (p) => p.set(set).setIfMissing(setIfMissing).unset(LEGACY_MEDIA_FIELDS));
    }
    await tx.commit({ visibility: "async" });
    console.log(`  ${Math.min(i + batch.length, assets.length)}/${assets.length}`);
  }
  console.log("");

  // --- 3. gallery documents ---------------------------------------------
  console.log("Writing gallery documents...");
  for (const { page, assets: pageAssets } of galleries) {
    const id = galleryId(page);
    // Already in Rion's curated order — orderGalleries did the sequencing.
    const wantedKeys = pageAssets.map((a) => documentId("mediaItem", a.page, a.assetKey));

    await client.createIfNotExists({
      _id: id,
      _type: GALLERY_FIELDS.type,
      [GALLERY_FIELDS.title]: GALLERY_TITLES[page] ?? page,
      [GALLERY_FIELDS.slug]: { _type: "slug", current: page },
      [GALLERY_FIELDS.media]: [],
    });

    // Drop the `items` array an earlier version wrote — the schema field is
    // `media`, so anything left in `items` is invisible in the Studio.
    await client.patch(id).unset(LEGACY_GALLERY_FIELDS).commit({ visibility: "async" });

    const existing =
      (await client.fetch<Array<{ _key: string }> | null>(
        `*[_id == $id][0].${GALLERY_FIELDS.media}[]{_key}`,
        { id },
      )) ?? [];
    const existingKeys = new Set(existing.map((item) => item._key));

    const toItem = (key: string) => ({
      _type: "reference",
      _key: key,
      _ref: key,
    });

    if (forceOrder) {
      await client
        .patch(id)
        .set({
          [GALLERY_FIELDS.title]: GALLERY_TITLES[page] ?? page,
          [GALLERY_FIELDS.media]: wantedKeys.map(toItem),
        })
        .commit({ visibility: "async" });
      console.log(`  ${page}: order reset to gallery-order.json — ${wantedKeys.length} item(s)`);
      continue;
    }

    const additions = wantedKeys.filter((key) => !existingKeys.has(key));
    if (additions.length === 0) {
      console.log(`  ${page}: up to date — ${existingKeys.size} item(s)`);
      continue;
    }

    await client
      .patch(id)
      .setIfMissing({ [GALLERY_FIELDS.media]: [] })
      .insert("after", `${GALLERY_FIELDS.media}[-1]`, additions.map(toItem))
      .commit({ visibility: "async" });
    console.log(`  ${page}: +${additions.length} item(s) appended (${existingKeys.size} kept in place)`);
  }

  console.log("\nDone.");
  console.log(`Ledger: ${path.relative(ROOT, LEDGER_PATH)} — keep it, it makes re-runs cheap.`);
  console.log("Every mediaItem's `alt` is seeded from its filename. Rion should review them.");
}

function reportDryRun(galleries: OrderedGallery[]) {
  const assets = galleries.flatMap((g) => g.assets);

  console.log("Would create these galleries, in this order:\n");
  for (const { page, assets: list } of galleries) {
    const videos = list.filter((a) => a.isVideo).length;
    const role = (TOP_LEVEL_PAGES as readonly string[]).includes(page)
      ? "top-level"
      : (FILM_PROJECT_PAGES as readonly string[]).includes(page)
        ? "film stills"
        : "other";
    console.log(
      `  ${galleryId(page).padEnd(22)} ${String(list.length).padStart(3)} item(s)` +
        `${videos ? `, ${videos} video` : ""}  [${role}]`,
    );
    // First few confirm at a glance that this is the curated run, not A-Z, and
    // that the header logo is no longer sitting at the front.
    console.log(`    1..3  ${list.slice(0, 3).map((a) => a.assetKey).join("  ")}`);
  }

  const dropped = galleries.filter((g) => g.headerMarkDropped).map((g) => g.page);
  const kept = galleries.filter(
    (g) => !g.headerMarkDropped && g.assets.some((a) => a.assetKey === HEADER_MARK_KEY),
  );
  console.log(
    `\n  header mark stripped from ${dropped.length} gallery(ies): ${dropped.join(", ") || "none"}`,
  );
  for (const g of kept) {
    console.log(`  header mark KEPT on '${g.page}' — it is the homepage overlap photo, not chrome`);
  }

  const totalBytes = assets.reduce((sum, asset) => {
    if (asset.isVideo && asset.video) {
      return (
        sum +
        [asset.video.mp4, asset.video.webm, asset.video.poster].reduce(
          (s, f) => s + statSync(f).size,
          0,
        )
      );
    }
    return sum + statSync(asset.sourcePath).size;
  }, 0);

  console.log(`\n  ${assets.length} mediaItem document(s)`);
  console.log(`  ${formatBytes(totalBytes)} of binaries to upload on a cold run`);
  console.log("\nSet SANITY_PROJECT_ID and SANITY_WRITE_TOKEN, then re-run without --dry-run.");
}

/** Bounded-concurrency map; keeps 579 MB of uploads from opening 376 sockets. */
async function runPool<T>(items: T[], size: number, worker: (item: T) => Promise<void>) {
  let cursor = 0;
  const runners = Array.from({ length: Math.min(size, items.length) }, async () => {
    while (cursor < items.length) {
      const index = cursor;
      cursor += 1;
      await worker(items[index]);
    }
  });
  await Promise.all(runners);
}

main().catch((error) => {
  console.error(error instanceof Error ? error.message : error);
  process.exitCode = 1;
});
