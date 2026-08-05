# Asset pipeline

Takes the 376 files downloaded from the Squarespace CDN and gets them into
Sanity, converting the animated GIFs to video on the way.

## Prerequisites

```bash
brew install ffmpeg           # for convert-gifs.sh
npm i -D @sanity/client tsx   # for the two TypeScript scripts
```

> `@sanity/client` is not in `package.json` yet. Until it is installed,
> `npx tsc -p tsconfig.json` reports it as a missing module. Whoever owns
> `tsconfig.json` may also want `"scripts"` in `exclude` so these one-off
> scripts stay out of the Next.js build typecheck.

## Order

```bash
./scripts/convert-gifs.sh                      # 1. GIF -> mp4 + webm + poster
./scripts/extract-order.sh                     # 2. recover the curated order
npx tsx scripts/audit-assets.ts --out=asset-audit.md   # 3. checklist for Rion
npx tsx scripts/upload-to-sanity.ts --dry-run  # 4. preview
npx tsx scripts/upload-to-sanity.ts            # 5. upload
```

## Two data sources, two jobs

Keeping these straight is the single most important thing in this pipeline.

| File | Supplies | Does **not** supply |
|---|---|---|
| `manifest-enriched.json` | width, height, aspectRatio, orientation, animated, bytes | **order** — it is alphabetical |
| `gallery-order.json` | Rion's curated per-page sequence | dimensions |

`download-rionezra-assets.sh` ran `sort -u` over the image URLs. That deduped
correctly but destroyed the sequence, so the manifest is alphabetical and
carries no ordering information at all. Ordering a gallery from it would
silently scramble all 13 — and gallery sequence is a stated non-negotiable.

## `extract-order.sh`

Re-fetches each of the 13 live pages and records image filenames in DOM order,
writing `gallery-order.json`. Read-only against the live site. Re-run it if the
live site changes before launch.

It derives its output path from its own location, so run it from this repo's
`scripts/`, not from a copy elsewhere.

## `convert-gifs.sh`

Reads `assets/`, writes `assets-video/`. Originals are left untouched.

Both encoders get `-pix_fmt yuv420p` and an even-dimension scale filter. GIFs
decode to `gbrap` (RGB + alpha), which neither libx264 nor libvpx-vp9 accepts,
and `yuv420p` requires even dimensions — twelve of these GIFs are 400×225, whose
height is odd. Alpha is flattened, which is what a full-frame `<video>` loop
wants. Every output is checked for non-zero size, so a failed encode can't pass
as success.

## `audit-assets.ts`

Two checks, emitted as a markdown checklist:

1. **Under 1500px wide** — screenshots used as source material that will read
   soft at full-bleed. Flagged, never upscaled. Animated GIFs are excluded; they
   ship as video and are judged on file size.
2. **Over 5MB as shipped** — measured *after* conversion, so a GIF is judged by
   its mp4 + webm rather than the original.

Also flags images the live site references but that are missing from `assets/`,
any page left with no usable imagery, and the items that need Rion's sign-off
but that no script can decide (alt text, gallery order, the `/247` typo).

`--json` for machine-readable output; `--min-width` / `--max-bytes` to retune.

## `upload-to-sanity.ts`

Reads `manifest-enriched.json`, uploads binaries, and writes `mediaItem` +
`gallery` documents with `aspectRatio` prefilled from the manifest.

Credentials come from the environment, never from the repo:

| Var | Notes |
|---|---|
| `SANITY_PROJECT_ID` | also reads `NEXT_PUBLIC_SANITY_PROJECT_ID`, `SANITY_STUDIO_PROJECT_ID` |
| `SANITY_DATASET` | default `production` |
| `SANITY_WRITE_TOKEN` | also reads `SANITY_API_TOKEN` |
| `SANITY_API_VERSION` | default `2024-10-01` |

`--dry-run` needs no credentials.

### Idempotency

Re-running is safe and cheap:

- Document `_id`s are derived from **`page` + `filename`**, never filename
  alone — ten filenames repeat across pages, and `Website+GRAIN.jpg` has two
  byte-distinct versions. A re-run targets the same documents.
- Binaries dedupe three ways: the local ledger at `scripts/.upload-state.json`,
  then a `sha1hash` lookup against the dataset, then Sanity's own hash dedupe.
  Deleting the ledger costs a query per asset, not a re-upload of 579MB. The
  ledger is written every 20 assets, so an interrupted run resumes.
- Manifest-derived fields are `set` every run. Human-editable fields (`alt`,
  `title`) are `setIfMissing`, so Studio edits survive.
- **Gallery items are merged, not replaced.** A new gallery is seeded in
  `gallery-order.json` order. On re-run, existing items keep their positions and
  only new ones are appended, so a reorder done in the Studio survives.
  `--force-order` opts into a full reset back to `gallery-order.json` order.

### What it skips

`Website+GRAIN.jpg` (13 entries, one per page) is a site-wide grain overlay
texture, not a portfolio photo. It belongs in CSS, not the CMS.

Anything in `gallery-order.json` with no matching file in `assets/` is warned
about and skipped rather than crashing the run. There is one such case today —
see "Known gaps" below.

### Known gaps

- **`portfolio/WEB.jpg` was never downloaded.** The page shows two distinct
  images, `Web.jpg` at position 1 and `WEB.jpg` at position 42. Those names
  collide on a case-insensitive filesystem, so the second download overwrote the
  first and only 97 of 98 files exist. Re-download under distinct names.
- **`home` has no imagery.** The only asset downloaded for it was the grain
  texture, and the live homepage exposes no other CDN image. The static overlap
  image that `/` needs has to be sourced separately.

### Galleries

One `gallery` document per manifest page. That is the five top-level ones —
`portfolio`, `human`, `film`, `wtf`, `home` — plus the eight film-project stills
galleries (`247`, `itrd`, `intro`, `insane`, `eloise`, `anticipation`, `better`,
`imsrry`), which the `filmProject` documents reference. Use `--pages=` to
restrict.

### Schema coupling

The `sanity/` schema is being written in a parallel session. The field names
this script writes are collected in `MEDIA_FIELDS` and `GALLERY_FIELDS` at the
top of `upload-to-sanity.ts` — if the schema lands with different names, edit
those two objects rather than hunting through the file.
