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

const COURIER = { fontFamily: "var(--font-courier)", color: OFF_WHITE };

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
        className="relative"
        style={{
          height: vwY(1025),
          background:
            "radial-gradient(ellipse 60% 55% at 50% 38%, #58080a 0%, #2e0405 45%, #000 82%)",
        }}
      >
        {titleArt ? (
          <div className="absolute left-[26.6vw] top-[3.32vw] w-[46.81vw]">
            {still(titleArt, "47vw", true)}
          </div>
        ) : null}

        <p
          className="absolute left-[21.28vw] top-[17.35vw] w-[57.45vw] text-center uppercase"
          style={{ ...COURIER, fontSize: vw(25), lineHeight: vw(33.5) }}
        >
          “{logline}”
        </p>

        <div className="absolute left-[19.48vw] top-[25vw] w-[61.1vw]">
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
        <div className="mt-[10.17vw] grid grid-cols-2 gap-[0.73vw] px-[4vw] md:grid-cols-4">
          {gridItems.map((item) => {
            const props = toMediaProps(item, { sizes: "(max-width: 768px) 50vw, 22.5vw" });
            if (!props) return null;
            return <MediaItem key={item._id} {...props} aspectRatio={338 / 143} />;
          })}
        </div>
      ) : null}

      {/* Poster beside the screenplay excerpt. */}
      <div className="relative mt-[16.76vw]" style={{ height: "50.5vw" }}>
        {posterItem ? (
          <div className="absolute left-[11.7vw] top-0 w-[34.04vw]">
            {still(posterItem, "34vw")}
          </div>
        ) : null}

        <div
          className="absolute left-[61.97vw] top-[8.18vw] w-[22.47vw] text-center"
          style={{ ...COURIER, fontSize: vw(25), lineHeight: vw(33.5) }}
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
        className="mt-[15.36vw] text-center"
        style={{ ...COURIER, fontSize: vw(25), lineHeight: vw(33.5) }}
      >
        CAST
      </p>
      <div className="mx-auto mt-[5.98vw] grid w-[92vw] grid-cols-1 gap-x-[16.22vw] gap-y-[8.98vw] md:w-auto md:grid-cols-2 md:px-[7.85vw]">
        {CAST.map(({ key, name }) => {
          const item = byKey.get(key);
          return (
            <figure key={key} className="m-0">
              {item ? still(item, "(max-width: 768px) 92vw, 34vw") : null}
              <figcaption
                className="mt-[4.12vw] text-center md:mt-[4.12vw]"
                style={{ ...COURIER, fontSize: vw(25), lineHeight: vw(33.5) }}
              >
                {name}
              </figcaption>
            </figure>
          );
        })}
      </div>

      {/* Credits. */}
      <div
        className="mt-[18.95vw] text-center"
        style={{ ...COURIER, fontSize: vw(25), lineHeight: vw(33.5) }}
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
        className="mt-[36.4vw] pb-[3.7vw] text-center md:mt-[36.4vw]"
        style={{ ...COURIER, fontSize: vw(25), lineHeight: vw(33.5) }}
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
