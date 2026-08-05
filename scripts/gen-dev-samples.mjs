#!/usr/bin/env node
/**
 * Builds the sample props for /dev/components from real assets.
 *
 * Reads manifest-enriched.json for dimensions, generates a 12px-wide base64
 * blur for each picked image with sharp, and writes the result to
 * src/app/dev/components/sample-media.json so the dev page can stay a plain
 * import with no build-time image work.
 *
 * Usage: node scripts/gen-dev-samples.mjs
 */
import { readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import sharp from "sharp";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const OUT = path.join(ROOT, "src/app/dev/components/sample-media.json");

/** Enough rows to judge the packing without optimizing 97 images in dev. */
const PORTFOLIO_COUNT = 30;
const FILM_COUNT = 9;

const manifest = JSON.parse(
  await readFile(path.join(ROOT, "manifest-enriched.json"), "utf8"),
);

const fromPage = (page) => manifest.filter((entry) => entry.page === page);

async function toSample(entry, index, label) {
  const file = path.join(ROOT, "assets", entry.page, entry.filename);
  const blurDataURL = entry.animated
    ? undefined
    : `data:image/jpeg;base64,${(
        await sharp(file).resize(12).jpeg({ quality: 45 }).toBuffer()
      ).toString("base64")}`;

  return {
    // Keyed on page + filename: ten filenames appear on more than one page.
    id: `${entry.page}/${entry.filename}`,
    src: `/dev/asset/assets/${entry.page}/${encodeURIComponent(entry.filename)}`,
    alt: `${label} ${index + 1}`,
    aspectRatio: entry.aspectRatio,
    unoptimized: entry.animated || undefined,
    blurDataURL,
  };
}

const portfolio = await Promise.all(
  fromPage("portfolio")
    .filter((entry) => !entry.animated)
    .slice(0, PORTFOLIO_COUNT)
    .map((entry, i) => toSample(entry, i, "Portfolio still")),
);

// Near-16:9 only — /247 also holds a few small square-ish screenshots that
// would misrepresent what a film gallery actually looks like.
const film = await Promise.all(
  fromPage("247")
    .filter((entry) => !entry.animated && entry.aspectRatio >= 1.5)
    .slice(0, FILM_COUNT)
    .map((entry, i) => toSample(entry, i, "24/7 film frame")),
);

// The one animated GIF on /portfolio, shown as MediaItem's video branch.
// scripts/convert-gifs.sh writes the mp4/webm/poster this points at.
const gif = fromPage("portfolio").find((entry) => entry.animated);
const gifBase = gif.filename.replace(/\.[^.]+$/, "");
const video = {
  id: `portfolio/${gifBase}`,
  kind: "video",
  src: `/dev/asset/assets-video/portfolio/${encodeURIComponent(gifBase)}.mp4`,
  webmSrc: `/dev/asset/assets-video/portfolio/${encodeURIComponent(gifBase)}.webm`,
  poster: `/dev/asset/assets-video/portfolio/${encodeURIComponent(gifBase)}-poster.jpg`,
  alt: "Stop motion loop",
  aspectRatio: gif.aspectRatio,
  sourceBytes: gif.bytes,
  sourceGif: `/dev/asset/assets/portfolio/${encodeURIComponent(gif.filename)}`,
};

await writeFile(
  OUT,
  `${JSON.stringify({ portfolio, film, video }, null, 2)}\n`,
);

console.log(
  `wrote ${path.relative(ROOT, OUT)} — ${portfolio.length} portfolio, ${film.length} film, 1 video`,
);
