import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import LiteYouTube from "@/components/LiteYouTube";
import Marquee from "@/components/Marquee";
import MediaItem from "@/components/MediaItem";
import RevealOnScroll from "@/components/RevealOnScroll";
import {
  FEATURED_SLUG,
  FILM_BAND_EXCLUDED_KEYS,
  FILM_THUMBNAIL_KEYS,
  LATEST_WORK_ORDER,
} from "@/lib/film-index";
import { imageUrl, blurUrl, toMediaProps } from "@/lib/media";
import { getFilmIndex, getGalleryBySlug } from "@/lib/sanity";
import type { FilmProject, MediaItem as SanityMediaItem, Series } from "@/lib/sanity";

export const metadata: Metadata = {
  title: "Film",
  description:
    "Motion work directed and produced by Rion Ezra — 24/7, Into The Rabbit Den, I'm Sorry I'm Sorry.",
  alternates: { canonical: "/film" },
};

/**
 * `/film` is the one dark page: black canvas, off-white type. Measured off the
 * live site at 1504px (divide by 15.04 for the vw values):
 *
 *   band     6 columns of 244×137 cells, 6px gutters, flush under the header
 *   FEATURED 61.7px display type, centered, off-white
 *   embed    803px wide, centered
 *   marquee  two rows of "EZ Dir. by" at 142px
 *   index    2 columns, 60px margins, 38px gap, Courier 14px captions
 */
const OFF_WHITE = "#F5F5F3";

/** One row of LATEST WORK. A series hub and a film are the same thing here. */
type Entry = {
  slug: string;
  title: string;
};

/** A film frame cropped to the original page's uniform 16:9 cell. */
function FilmCell({
  item,
  sizes,
  priority,
}: {
  item: SanityMediaItem;
  sizes: string;
  priority?: boolean;
}) {
  const props = toMediaProps(item, { sizes, priority });
  if (!props) return null;
  return <MediaItem {...props} aspectRatio={16 / 9} />;
}

export default async function FilmPage() {
  const [index, gallery] = await Promise.all([
    getFilmIndex(),
    getGalleryBySlug("film"),
  ]);

  const films = new Map<string, FilmProject>();
  const seriesBySlug = new Map<string, Series>();
  for (const s of index.series) {
    seriesBySlug.set(s.slug, s);
    for (const episode of s.episodes ?? []) films.set(episode.slug, episode);
  }
  for (const film of index.standalone) films.set(film.slug, film);

  const featured = films.get(FEATURED_SLUG) ?? index.standalone[0] ?? null;
  if (!featured) notFound();

  // Frames keyed by the import's assetKey, so a thumbnail can be pulled out of
  // the gallery by name rather than by position.
  const byKey = new Map<string, SanityMediaItem>();
  for (const item of gallery?.media ?? []) {
    if (item.assetKey) byKey.set(item.assetKey, item);
  }

  const entries: Entry[] = LATEST_WORK_ORDER.flatMap((slug) => {
    const series = seriesBySlug.get(slug);
    if (series) return [{ slug, title: series.title }];

    const film = films.get(slug);
    if (!film) return [];

    return [{ slug, title: film.title }];
  });

  // The band above FEATURED is everything the LATEST WORK list does not use.
  const bandMedia = (gallery?.media ?? []).filter(
    (item) => !item.assetKey || !FILM_BAND_EXCLUDED_KEYS.has(item.assetKey),
  );

  const featuredPoster = imageUrl(featured.poster, 1600);

  return (
    <div className="bg-black" style={{ color: OFF_WHITE }}>
      <h1 className="sr-only">Film</h1>

      {/* The motion band: 18 looping frames, 6 across on desktop and 2 across
          with hairline gutters on mobile, flush to every edge. */}
      {bandMedia.length ? (
        <div className="grid grid-cols-2 gap-[2px] p-[2px] md:grid-cols-6 md:gap-[0.4vw] md:p-[0.4vw]">
          {bandMedia.map((item, i) => (
            <FilmCell
              key={item._id}
              item={item}
              sizes="(max-width: 768px) 50vw, 17vw"
              priority={i < 6}
            />
          ))}
        </div>
      ) : null}

      <h2
        className="type-display mt-[14.9vw] text-center text-[16.1vw] md:mt-[4.65vw] md:text-[4.1vw]"
        style={{ lineHeight: 1, color: OFF_WHITE }}
      >
        Featured
      </h2>

      <div className="mx-auto mt-[10vw] w-[88vw] md:mt-[0.5vw] md:w-[53.4vw]">
        <LiteYouTube
          videoId={featured.videoId}
          title={featured.title}
          platform={featured.platform}
          poster={featuredPoster ?? undefined}
          blurDataURL={blurUrl(featured.poster)}
          sizes="(max-width: 768px) 88vw, 53.4vw"
        />
      </div>

      {/* Two rows of giant credit marquee, running opposite directions. */}
      <div className="mt-[8vw] overflow-hidden [--mqf-fs:22.45vw] [--mqf-lh:1.03] md:mt-[2vw] md:[--mqf-fs:9.46vw] md:[--mqf-lh:1.15]">
        <Marquee
          text="EZ Dir. by"
          duration={32}
          gap="0.5em"
          className="type-display"
          style={{ fontSize: "var(--mqf-fs)", lineHeight: "var(--mqf-lh)", color: OFF_WHITE }}
        />
        <Marquee
          text="EZ Dir. by"
          duration={32}
          direction="right"
          gap="0.5em"
          className="type-display"
          style={{ fontSize: "var(--mqf-fs)", lineHeight: "var(--mqf-lh)", color: OFF_WHITE }}
        />
      </div>

      <h2
        className="type-display mt-[10vw] text-center text-[12.08vw] md:mt-[1vw] md:text-[4.16vw]"
        style={{ lineHeight: 1, color: OFF_WHITE }}
      >
        Latest Work
      </h2>

      <ul className="mt-[8vw] grid grid-cols-2 gap-x-[2.53vw] gap-y-[6.7vw] px-[4vw] pb-[6vw] md:mt-[4.1vw] md:gap-y-[3.5vw]">
        {entries.map((entry, i) => {
          const thumbKey = FILM_THUMBNAIL_KEYS[entry.slug];
          const source = thumbKey ? byKey.get(thumbKey) : undefined;
          const thumb = source
            ? toMediaProps(source, { sizes: "45vw" })
            : null;

          return (
            <li key={entry.slug}>
              <RevealOnScroll delay={(i % 2) * 120}>
                <Link
                  href={`/${entry.slug}`}
                  className="group block"
                  aria-label={entry.title}
                >
                  {thumb ? (
                    <div className="relative overflow-hidden">
                      <MediaItem {...thumb} aspectRatio={16 / 9} />
                      <span
                        aria-hidden="true"
                        className="absolute inset-0 bg-overlay opacity-0 transition-opacity duration-[140ms] ease-in-out group-hover:opacity-100"
                      />
                    </div>
                  ) : (
                    <div className="w-full bg-white/5" style={{ aspectRatio: 16 / 9 }} />
                  )}

                  <p
                    className="mt-[14px] font-accent text-[14px]"
                    style={{ color: OFF_WHITE }}
                  >
                    {entry.title}
                  </p>
                </Link>
              </RevealOnScroll>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
