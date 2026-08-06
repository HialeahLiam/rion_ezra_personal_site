import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import LiteYouTube from "@/components/LiteYouTube";
import Marquee from "@/components/Marquee";
import MasonryGrid from "@/components/MasonryGrid";
import MediaItem from "@/components/MediaItem";
import RevealOnScroll from "@/components/RevealOnScroll";
import Section from "@/components/Section";
import {
  FEATURED_SLUG,
  FILM_BAND_EXCLUDED_KEYS,
  FILM_THUMBNAIL_KEYS,
  LATEST_WORK_ORDER,
} from "@/lib/film-index";
import { FILM_SIZES, imageUrl, blurUrl, toMasonryItems, toMediaProps } from "@/lib/media";
import { getFilmIndex, getGalleryBySlug } from "@/lib/sanity";
import type { FilmProject, MediaItem as SanityMediaItem, Series } from "@/lib/sanity";

export const metadata: Metadata = {
  title: "Film",
  description:
    "Motion work directed and produced by Rion Ezra — 24/7, Into The Rabbit Den, I'm Sorry I'm Sorry.",
  alternates: { canonical: "/film" },
};

/** One row of LATEST WORK. A series hub and a film are the same thing here. */
type Entry = {
  slug: string;
  title: string;
  /** Episodes are labelled with their series; standalone films are not. */
  kicker: string | null;
};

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
    if (series) return [{ slug, title: series.title, kicker: "Series" }];

    const film = films.get(slug);
    if (!film) return [];

    return [{ slug, title: film.title, kicker: film.series?.title ?? null }];
  });

  // The band above FEATURED is everything the LATEST WORK list does not use.
  const bandItems = toMasonryItems(
    (gallery?.media ?? []).filter(
      (item) => !item.assetKey || !FILM_BAND_EXCLUDED_KEYS.has(item.assetKey),
    ),
    { sizes: FILM_SIZES, priorityCount: 2 },
  );

  const featuredPoster = imageUrl(featured.poster, 1600);

  return (
    <>
      <h1 className="sr-only">Film</h1>

      {bandItems.length ? (
        <Section band="bg" padded={false}>
          <MasonryGrid items={bandItems} columns={3} mobileColumns={2} />
        </Section>
      ) : null}

      <Section band="surface" className="py-12 md:py-16">
        <h2 className="font-accent text-[18.2px] tracking-ui text-ink uppercase md:text-[25px]">
          Featured
        </h2>

        <div className="mt-6">
          <LiteYouTube
            videoId={featured.videoId}
            title={featured.title}
            platform={featured.platform}
            poster={featuredPoster ?? undefined}
            blurDataURL={blurUrl(featured.poster)}
            sizes="100vw"
          />
        </div>
      </Section>

      <Section band="bg" padded={false} className="py-6">
        <Marquee
          text="Dir. by EZ"
          duration={24}
          gap="0.6em"
          className="type-display text-[38px] md:text-[62px]"
        />
      </Section>

      <Section band="surface" className="py-12 md:py-16">
        <h2 className="font-accent text-[18.2px] tracking-ui text-ink uppercase md:text-[25px]">
          Latest Work
        </h2>

        <ul className="mt-8 grid grid-cols-1 gap-x-3 gap-y-10 md:grid-cols-2">
          {entries.map((entry, i) => {
            const thumbKey = FILM_THUMBNAIL_KEYS[entry.slug];
            const source = thumbKey ? byKey.get(thumbKey) : undefined;
            const thumb = source
              ? toMediaProps(source, { sizes: FILM_SIZES })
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
                        <MediaItem {...thumb} />
                        <span
                          aria-hidden="true"
                          className="absolute inset-0 bg-overlay opacity-0 transition-opacity duration-[140ms] ease-in-out group-hover:opacity-100"
                        />
                      </div>
                    ) : (
                      <div className="w-full bg-ink/5" style={{ aspectRatio: 16 / 9 }} />
                    )}

                    <p className="type-display mt-3 text-[22px] md:text-[28px]">
                      {entry.title}
                    </p>
                    {entry.kicker ? (
                      <p className="mt-1 font-accent text-[10px] tracking-ui text-ink uppercase md:text-[12px]">
                        {entry.kicker}
                      </p>
                    ) : null}
                  </Link>
                </RevealOnScroll>
              </li>
            );
          })}
        </ul>
      </Section>
    </>
  );
}
