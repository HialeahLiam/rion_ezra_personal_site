import type { Metadata } from "next";
import { notFound } from "next/navigation";
import LiteYouTube from "@/components/LiteYouTube";
import MediaItem from "@/components/MediaItem";
import { blurUrl, imageUrl, toMediaProps } from "@/lib/media";
import { getGalleryBySlug, getSeriesBySlug } from "@/lib/sanity";
import type { MediaItem as SanityMediaItem } from "@/lib/sanity";

export const metadata: Metadata = {
  title: "Into The Rabbit Den",
  description:
    "A kid on the run collides with a group of teenage serial killers road-tripping across America.",
  alternates: { canonical: "/itrd" },
  openGraph: {
    title: "Into The Rabbit Den — Rion Ezra",
    type: "video.other",
    url: "/itrd",
  },
};

/**
 * `/itrd` is the series pitch page and nothing else on the site looks like
 * it: a dark-red glow hero with the title art and the one Vimeo embed, a
 * 4-column cinemascope stills grid, the poster beside a screenplay excerpt,
 * a cast section, credits, a wide production still and a contact block. All
 * of it measured off the live site at 1504px (÷15.04 for vw).
 *
 * The text below — dialogue, cast names, credits, emails — is scraped from
 * the live page. It is presentation-fixed content that has no CMS home yet;
 * if Rion wants to edit it, it graduates to fields on the `series` document.
 */

const vw = (px: number) => `${(px / 15.04).toFixed(3)}vw`;
/** Page y-coordinates were measured with the 93px fixed header in view. */
const vwY = (px: number) => vw(px - 93);

const OFF_WHITE = "#F5F5F3";

/** assetKeys of the frames the layout places by hand, in the itrd gallery. */
const TITLE_ART_KEY = "7d114fad_TITLE+3.png";
const POSTER_KEY = "3ebc4b9f_poster+FINAL+JPEG.jpg";
const WIDE_KEYS = ["24889edd_IMG_5217.JPG", "f638fc41_IMG_5216.JPG"];
/** Cast, in page order: photo key and the name under it. */
const CAST: Array<{ key: string; name: string }> = [
  { key: "cbbffe0d_Screenshot+2024-06-19+at+1.39.54+AM.jpg", name: "NIC SUAREZ" },
  { key: "1db56b1e_Screenshot+2024-06-19+at+11.44.40+AM.jpg", name: "DANAE RIVERS" },
  { key: "e3ccc6df_Screenshot+2024-07-19+at+6.12.57+PM.png", name: "MAXIMILIAN SEED" },
  { key: "46c95ef1_Screenshot+2024-06-19+at+12.56.51+AM.jpg", name: "RION EZRA" },
  { key: "53f5efb4_Screenshot+2024-07-19+at+6.03.42+PM.png", name: "DAVID ALCANTAR" },
  { key: "326656b4_Screenshot+2024-07-19+at+6.16.46+PM.png", name: "FAITH KNAPP" },
];

/** Everything the sections above pull out by key; the stills grid is the rest. */
const PLACED_KEYS = new Set([
  TITLE_ART_KEY,
  POSTER_KEY,
  ...WIDE_KEYS,
  // Cast photos that appear only in the cast section. Nic Suarez's frame also
  // sits in the stills grid on the live page, so it stays out of this set.
  ...CAST.slice(1).map((c) => c.key),
]);

const COURIER = { fontFamily: "var(--font-courier)", color: OFF_WHITE, lineHeight: 1.34 };

/** Courier body size: 20.9px at 375, 25px at 1504. */
const COURIER_CLS = "text-[5.57vw] md:text-[1.662vw]";

export default async function ItrdPage() {
  const [series, gallery] = await Promise.all([
    getSeriesBySlug("itrd"),
    getGalleryBySlug("itrd"),
  ]);
  if (!series?.videoId) notFound();

  const media = gallery?.media ?? [];
  const byKey = new Map<string, SanityMediaItem>();
  for (const item of media) if (item.assetKey) byKey.set(item.assetKey, item);

  const titleArt = byKey.get(TITLE_ART_KEY) ?? null;
  const posterItem = byKey.get(POSTER_KEY) ?? null;
  const wide = byKey.get(WIDE_KEYS[0]) ?? null;
  const wideThumbs = WIDE_KEYS.map((k) => byKey.get(k)).filter(
    (i): i is SanityMediaItem => Boolean(i),
  );
  const gridItems = media.filter(
    (item) => !item.assetKey || !PLACED_KEYS.has(item.assetKey),
  );

  const posterUrl = posterItem ? imageUrl(posterItem.image, 1600) : null;
  const logline =
    series.logline ??
    "A kid on the run collides with a group of teenage serial killers road-tripping across America.";

  const still = (item: SanityMediaItem | null, sizes: string, priority = false) => {
    if (!item) return null;
    const props = toMediaProps(item, { sizes, priority });
    return props ? <MediaItem {...props} /> : null;
  };

  return (
    <div className="bg-black" style={{ color: OFF_WHITE }}>
      <h1 className="sr-only">Into The Rabbit Den</h1>

      {/* Hero: title art and the Vimeo embed on a dark-red glow. The live
          page runs a background video here; the static glow stands in. */}
      <div
        className="relative pb-[10vw] md:h-[61.968vw] md:pb-0"
        style={{
          background:
            "radial-gradient(ellipse 60% 55% at 50% 38%, #58080a 0%, #2e0405 45%, #000 82%)",
        }}
      >
        {titleArt ? (
          <div className="mx-auto w-[88vw] pt-[5.6vw] md:absolute md:left-[26.6vw] md:top-[3.32vw] md:mx-0 md:w-[46.81vw] md:pt-0">
            {still(titleArt, "(max-width: 768px) 88vw, 47vw", true)}
          </div>
        ) : null}

        {/* The logline doesn't fit the mobile hero on the live site. */}
        <p
          className={`hidden text-center uppercase md:absolute md:left-[21.28vw] md:top-[17.35vw] md:block md:w-[57.45vw] ${COURIER_CLS}`}
          style={COURIER}
        >
          “{logline}”
        </p>

        <div className="mx-auto mt-[13.9vw] w-[88vw] md:absolute md:left-[19.48vw] md:top-[25vw] md:mx-0 md:mt-0 md:w-[61.1vw]">
          <LiteYouTube
            videoId={series.videoId}
            title="Into The Rabbit Den"
            platform={series.platform ?? "vimeo"}
            poster={imageUrl(series.poster, 1600) ?? posterUrl ?? undefined}
            blurDataURL={blurUrl(series.poster) ?? (posterItem ? blurUrl(posterItem.image) : undefined)}
            sizes="61vw"
          />
        </div>
      </div>

      {/* 24 cinemascope frames, 4 across. */}
      {gridItems.length ? (
        <div className="mt-[35.5vw] grid grid-cols-2 gap-[2px] px-[6.13vw] md:mt-[10.17vw] md:grid-cols-4 md:gap-[0.73vw] md:px-[4vw]">
          {gridItems.map((item) => {
            const props = toMediaProps(item, { sizes: "(max-width: 768px) 50vw, 22.5vw" });
            if (!props) return null;
            return <MediaItem key={item._id} {...props} aspectRatio={338 / 143} />;
          })}
        </div>
      ) : null}

      {/* Poster beside the screenplay excerpt; stacked on mobile. */}
      <div className="relative mt-[16.76vw] md:h-[50.5vw]">
        {posterItem ? (
          <div className="mx-auto w-[88vw] md:absolute md:left-[11.7vw] md:top-0 md:mx-0 md:w-[34.04vw]">
            {still(posterItem, "(max-width: 768px) 88vw, 34vw")}
          </div>
        ) : null}

        <div
          className={`mx-auto mt-[8vw] w-[88vw] text-center md:absolute md:left-[61.97vw] md:top-[8.18vw] md:mx-0 md:mt-0 md:w-[22.47vw] ${COURIER_CLS}`}
          style={COURIER}
        >
          <p>REESE</p>
          <p className="mt-[1.06vw]">
            Work, school, debt, even fucking prison. What’s the one common
            factor?
          </p>
          <p className="mt-[3.39vw]">ABEL</p>
          <p className="mt-[1.06vw]">Making money off people?</p>
          <p className="mt-[3.39vw]">REESE</p>
          <p className="mt-[1.06vw]">(he smiles)</p>
          <p className="mt-[1.06vw]">
            You get it…Freedom… <em>Freedom</em>
          </p>
        </div>
      </div>

      {/* Cast. */}
      <p
        className={`mt-[15.36vw] text-center ${COURIER_CLS}`}
        style={COURIER}
      >
        CAST
      </p>
      <div className="mx-auto mt-[5.98vw] grid w-[88vw] grid-cols-1 gap-x-[16.22vw] gap-y-[8.98vw] md:w-auto md:grid-cols-2 md:px-[7.85vw]">
        {CAST.map(({ key, name }) => {
          const item = byKey.get(key);
          return (
            <figure key={key} className="m-0">
              {item ? still(item, "(max-width: 768px) 92vw, 34vw") : null}
              <figcaption
                className={`mt-[3vw] text-center md:mt-[4.12vw] ${COURIER_CLS}`}
                style={COURIER}
              >
                {name}
              </figcaption>
            </figure>
          );
        })}
      </div>

      {/* Credits. */}
      <div
        className={`mt-[18.95vw] text-center ${COURIER_CLS}`}
        style={COURIER}
      >
        <p>DIRECTED BY</p>
        <p className="mt-[1.06vw]">RION EZRA AND CARSON MALONE</p>
      </div>

      {/* The wide production still, with the live page's slideshow reduced to
          its first frame and the two thumbnails kept as a static strip. */}
      <div className="mx-auto mt-[11.44vw] w-[92vw]">
        {wide ? still(wide, "92vw") : null}
      </div>
      {wideThumbs.length === 2 ? (
        <div className="mt-[1.66vw] flex justify-center gap-[0.66vw]">
          {wideThumbs.map((item) => {
            const props = toMediaProps(item, { sizes: "6vw" });
            if (!props) return null;
            return (
              <div key={item._id} className="w-[5.32vw]">
                <MediaItem {...props} aspectRatio={1} />
              </div>
            );
          })}
        </div>
      ) : null}

      {/* Contact. */}
      <div
        className={`mt-[36.4vw] pb-[8vw] text-center md:pb-[3.7vw] ${COURIER_CLS}`}
        style={COURIER}
      >
        <p>Contact:</p>
        <p className="mt-[1.06vw]">
          <a href="mailto:rion@rionezra.com" className="transition-opacity duration-[140ms] ease-in-out hover:opacity-60">
            rion@rionezra.com
          </a>
        </p>
        <p className="mt-[1.06vw]">
          <a href="mailto:carsonmalone.film@gmail.com" className="transition-opacity duration-[140ms] ease-in-out hover:opacity-60">
            carsonmalone.film@gmail.com
          </a>
        </p>
      </div>
    </div>
  );
}
