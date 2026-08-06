import type { Metadata } from "next";
import { notFound } from "next/navigation";
import LiteYouTube from "@/components/LiteYouTube";
import MediaItem from "@/components/MediaItem";
import { FILM_PAGE_STYLE } from "@/lib/film-index";
import { blurUrl, imageUrl, toMediaProps } from "@/lib/media";
import {
  getFilmProjectBySlug,
  getFilmSlugs,
  getGalleryBySlug,
} from "@/lib/sanity";
import type { Gallery, MediaItem as SanityMediaItem, SanityImage } from "@/lib/sanity";

/**
 * The seven film pages — `247`, `intro`, `insane`, `eloise`, `anticipation`,
 * `better`, `imsrry` — served by one route. `/itrd`, the series pitch page,
 * has its own static route with its own layout.
 *
 * They sit at the top level rather than under `/film/` because that is where
 * Squarespace put them and the URLs are live.
 *
 * The layout is the live site's, measured at 1504px (÷15.04 for vw): a black
 * page, two overlapping collage stills top right, the title in the page's own
 * color centered over a centered uppercase synopsis on the left, a 1035×585
 * embed, then a 6-column grid of 224×126 stills with 8px gaps inside 60px
 * margins. The collage is the gallery's first two frames; the grid is the
 * rest.
 */

type Params = { project: string };

export const dynamicParams = false;

const vw = (px: number) => `${(px / 15.04).toFixed(3)}vw`;
/** Page y-coordinates were measured with the 93px fixed header in view. */
const vwY = (px: number) => vw(px - 93);

const OFF_WHITE = "#F5F5F3";

export async function generateStaticParams(): Promise<Params[]> {
  const slugs = await getFilmSlugs();
  // `/itrd` is a static route with a bespoke layout — see app/itrd/page.tsx.
  return slugs.filter((s) => s !== "itrd").map((project) => ({ project }));
}

/**
 * The frame shown before anyone presses play. Prefers whatever Rion set in
 * the Studio, then falls back to the first gallery still.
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
  const film = await getFilmProjectBySlug(project);
  if (!film) return { title: "Not found" };

  return {
    title: film.title,
    description: film.synopsis ?? undefined,
    alternates: { canonical: `/${project}` },
    openGraph: {
      title: `${film.title} — Rion Ezra`,
      description: film.synopsis ?? undefined,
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
  const film = await getFilmProjectBySlug(project);
  if (!film) notFound();

  const style = FILM_PAGE_STYLE[project];
  if (!style) notFound();

  const stills = film.stills?.slug
    ? await getGalleryBySlug(film.stills.slug)
    : null;
  const media = stills?.media ?? [];

  const collageItems = media.slice(0, 2);
  const gridItems = media.slice(2);

  const poster = posterFor(film.poster, stills);

  return (
    <div className="bg-black" style={{ color: OFF_WHITE }}>
      {/* Title + synopsis in the left column, collage stills to the right.
          The zone's height runs to the embed's measured top. */}
      <div className="relative" style={{ height: vwY(style.embedTop) }}>
        {collageItems.map((item, i) => {
          const props = toMediaProps(item, {
            sizes: `${Math.round(style.collage[i][2] / 15.04)}vw`,
            priority: true,
          });
          if (!props) return null;
          const [x, y, w] = style.collage[i];
          return (
            <div
              key={item._id}
              className="absolute"
              style={{ left: vw(x), top: vwY(y), width: vw(w), zIndex: i === 1 ? 10 : 0 }}
            >
              <MediaItem {...props} />
            </div>
          );
        })}

        <h1
          className="type-display absolute left-[7.85vw] w-[26.33vw] text-center"
          style={{
            top: vwY(style.titleTop),
            fontSize: vw(style.titlePx),
            lineHeight: 1.3,
            color: style.titleColor,
          }}
        >
          {film.title}
        </h1>

        {film.synopsis ? (
          <p
            className="type-display absolute left-[7.85vw] w-[26.33vw] text-center"
            style={{
              top: vwY(style.synopsisTop),
              fontSize: vw(16),
              lineHeight: vw(20.8),
              color: OFF_WHITE,
            }}
          >
            {film.synopsis}
          </p>
        ) : null}
      </div>

      <div className="mx-auto w-[92vw] md:w-[68.82vw]">
        <LiteYouTube
          videoId={film.videoId}
          title={film.title}
          platform={film.platform}
          poster={poster.src}
          blurDataURL={poster.blur}
          sizes="(max-width: 768px) 92vw, 68.8vw"
        />
      </div>

      {gridItems.length ? (
        <div className="mt-[10.97vw] grid grid-cols-2 gap-[0.53vw] px-[4vw] pb-[4vw] md:grid-cols-6">
          {gridItems.map((item) => {
            const props = toMediaProps(item, {
              sizes: "(max-width: 768px) 50vw, 15vw",
            });
            if (!props) return null;
            return <MediaItem key={item._id} {...props} aspectRatio={16 / 9} />;
          })}
        </div>
      ) : (
        <div className="pb-[4vw]" />
      )}
    </div>
  );
}
