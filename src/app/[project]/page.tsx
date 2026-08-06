import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import LiteYouTube from "@/components/LiteYouTube";
import MasonryGrid from "@/components/MasonryGrid";
import RevealOnScroll from "@/components/RevealOnScroll";
import Section from "@/components/Section";
import { FILM_SIZES, blurUrl, imageUrl, toMasonryItems } from "@/lib/media";
import {
  getFilmProjectBySlug,
  getFilmSlugs,
  getGalleryBySlug,
  getSeriesBySlug,
} from "@/lib/sanity";
import type {
  FilmProject,
  Gallery,
  MediaItem as SanityMediaItem,
  SanityImage,
  Series,
  VideoPlatform,
} from "@/lib/sanity";

/**
 * Every film page. Eight slugs — `247`, `itrd`, `intro`, `insane`, `eloise`,
 * `anticipation`, `better`, `imsrry` — served by one route.
 *
 * They sit at the top level rather than under `/film/` because that is where
 * Squarespace put them and the URLs are live. This route is therefore the
 * site's catch-all: anything that is not a known static route lands here, and
 * anything that is not a known film 404s.
 */

type Params = { project: string };

export const dynamicParams = false;

export async function generateStaticParams(): Promise<Params[]> {
  const slugs = await getFilmSlugs();
  return slugs.map((project) => ({ project }));
}

/** A film project and a series hub render the same page; this is their union. */
type Subject = {
  title: string;
  platform: VideoPlatform;
  videoId: string;
  /** A film's synopsis or a series' logline. */
  blurb: string | null;
  poster: SanityImage | null;
  stillsSlug: string | null;
  /** Set on episodes: the series they belong to. */
  partOf: { slug: string; title: string } | null;
  /** Set on a series hub: its episodes, in running order. */
  episodes: FilmProject[];
};

async function resolve(slug: string): Promise<Subject | null> {
  const [film, series] = await Promise.all([
    getFilmProjectBySlug(slug),
    getSeriesBySlug(slug),
  ]);

  if (series) {
    // The series hub. `/itrd` is the one Vimeo embed on the site; the schema
    // leaves platform optional on a series, so default it the same way a film
    // does rather than assuming Vimeo for every future series.
    if (!series.videoId) return null;
    return {
      title: series.title,
      platform: series.platform ?? "youtube",
      videoId: series.videoId,
      blurb: series.logline,
      poster: series.poster,
      stillsSlug: series.stills?.slug ?? null,
      partOf: null,
      episodes: series.episodes ?? [],
    };
  }

  if (!film) return null;

  return {
    title: film.title,
    platform: film.platform,
    videoId: film.videoId,
    blurb: film.synopsis,
    poster: film.poster,
    stillsSlug: film.stills?.slug ?? null,
    partOf: film.series,
    episodes: [],
  };
}

/**
 * The frame shown before anyone presses play.
 *
 * Prefers whatever Rion set in the Studio. Falling back to the first still
 * matters most on `/itrd`: Vimeo exposes no thumbnail URL without an API call,
 * so an unposted Vimeo embed is a flat black rectangle.
 */
function posterFor(
  poster: SanityImage | null,
  stills: Gallery | null,
): { src: string | undefined; blur: string | undefined } {
  const explicit = imageUrl(poster, 1600);
  if (explicit) return { src: explicit, blur: blurUrl(poster) };

  const first = (stills?.media ?? []).find(
    (item: SanityMediaItem) => item.kind === "image" && item.image?.asset?._id,
  );
  if (!first) return { src: undefined, blur: undefined };

  return { src: imageUrl(first.image, 1600) ?? undefined, blur: blurUrl(first.image) };
}

export async function generateMetadata({
  params,
}: {
  params: Promise<Params>;
}): Promise<Metadata> {
  const { project } = await params;
  const subject = await resolve(project);
  if (!subject) return { title: "Not found" };

  return {
    title: subject.title,
    description: subject.blurb ?? undefined,
    alternates: { canonical: `/${project}` },
    openGraph: {
      title: `${subject.title} — Rion Ezra`,
      description: subject.blurb ?? undefined,
      type: "video.other",
      url: `/${project}`,
    },
  };
}

export default async function ProjectPage({
  params,
}: {
  params: Promise<Params>;
}) {
  const { project } = await params;
  const subject = await resolve(project);
  if (!subject) notFound();

  const stills = subject.stillsSlug
    ? await getGalleryBySlug(subject.stillsSlug)
    : null;

  const poster = posterFor(subject.poster, stills);

  // Film frames are near-16:9 — around 95% of them across these eight pages.
  // Two wide columns suit them; the three-up used on /portfolio would shrink
  // each frame to a strip.
  const items = toMasonryItems(stills?.media, {
    sizes: FILM_SIZES,
    priorityCount: 2,
  });

  return (
    <>
      <Section band="bg" className="pt-10 pb-8 md:pt-14 md:pb-10">
        {subject.partOf ? (
          <Link
            href={`/${subject.partOf.slug}`}
            className="font-accent text-[10px] tracking-ui text-ink uppercase transition-colors duration-[140ms] ease-in-out hover:text-black md:text-[12px]"
          >
            ← {subject.partOf.title}
          </Link>
        ) : null}

        <h1 className="type-display mt-3 text-display-lg">{subject.title}</h1>

        {subject.blurb ? (
          <p className="mt-6 max-w-[52ch] text-[17.8px] leading-[1.4] tracking-ui text-ink md:text-[30px]">
            {subject.blurb}
          </p>
        ) : null}
      </Section>

      <Section band="surface" padded={false} className="pb-10">
        <LiteYouTube
          videoId={subject.videoId}
          title={subject.title}
          platform={subject.platform}
          poster={poster.src}
          blurDataURL={poster.blur}
          sizes="100vw"
        />
      </Section>

      {subject.episodes.length ? (
        <Section band="bg" className="py-12 md:py-16">
          <h2 className="font-accent text-[18.2px] tracking-ui text-ink uppercase md:text-[25px]">
            Episodes
          </h2>
          <ol className="mt-6 border-t border-ink/15">
            {subject.episodes.map((episode) => (
              <li key={episode.slug} className="border-b border-ink/15">
                <Link
                  href={`/${episode.slug}`}
                  className="flex items-baseline gap-4 py-4 transition-colors duration-[140ms] ease-in-out hover:text-black"
                >
                  <span className="font-accent text-[12px] tracking-ui text-ink md:text-[18.2px]">
                    {String(episode.episodeNumber ?? "").padStart(2, "0")}
                  </span>
                  <span className="type-display text-[22px] md:text-[30px]">
                    {episode.title}
                  </span>
                </Link>
              </li>
            ))}
          </ol>
        </Section>
      ) : null}

      {items.length ? (
        <Section band={subject.episodes.length ? "surface" : "bg"} padded={false} className="pb-24">
          <RevealOnScroll>
            <h2 className="sr-only">Stills</h2>
            <MasonryGrid items={items} columns={2} mobileColumns={1} />
          </RevealOnScroll>
        </Section>
      ) : null}
    </>
  );
}
