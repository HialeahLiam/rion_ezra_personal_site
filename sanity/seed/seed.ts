/**
 * Seeds the document skeleton for rionezra.com: the galleries, the eight film
 * pages, Into The Rabbit Den and its five episodes, and the two one-of-a-kind
 * pages.
 *
 *   NEXT_PUBLIC_SANITY_PROJECT_ID=xxx SANITY_API_WRITE_TOKEN=sk... npm run seed
 *
 * Additive and safe to re-run: every write is `createIfNotExists`, so nothing
 * you have edited in the Studio is overwritten. The one exception is the
 * series' episode list, which is filled in only while it is still empty.
 *
 * Pictures are not uploaded here — that is `scripts/upload-to-sanity.ts`. The
 * documents this creates will show validation warnings for their missing
 * thumbnails until then, which is the point: it is the list of what is left.
 */

import { createClient } from "@sanity/client";

const projectId = process.env.NEXT_PUBLIC_SANITY_PROJECT_ID;
const dataset = process.env.NEXT_PUBLIC_SANITY_DATASET ?? "production";
const token = process.env.SANITY_API_WRITE_TOKEN;

if (!projectId) {
  throw new Error("NEXT_PUBLIC_SANITY_PROJECT_ID is not set. See sanity/README.md.");
}
if (!token) {
  throw new Error(
    "SANITY_API_WRITE_TOKEN is not set. Create an Editor token at sanity.io/manage. Never commit it.",
  );
}

const client = createClient({
  projectId,
  dataset,
  token,
  apiVersion: "2026-08-05",
  useCdn: false,
});

/* -------------------------------------------------------------------------- */
/* The content                                                                */
/* -------------------------------------------------------------------------- */

/**
 * Document ids are derived from slugs so re-running targets the same docs.
 *
 * ⚠️ Hyphens, never dots. Sanity reads a `.` in a document id as a path
 * separator for access control — that is the mechanism behind the `drafts.`
 * prefix — and a public dataset's read grant does not extend to a namespaced
 * path. A document called `film.247` is created happily, is returned to any
 * request carrying a token, and is invisible to every anonymous read, which
 * includes the ones `next build` makes. The symptom is not an error: it is
 * `generateStaticParams` quietly returning an empty array and eight film pages
 * silently not existing.
 *
 * `galleryId` must additionally stay byte-identical to the one in
 * `scripts/lib/manifest.ts`, which is what `scripts/upload-to-sanity.ts` keyed
 * all 13 galleries on. A mismatch does not error either — `createIfNotExists`
 * just creates a second, empty gallery beside the real one, and
 * `*[_type == "gallery" && slug.current == $slug][0]` then picks whichever the
 * index happens to return first.
 */
const docId = (prefix: string, slug: string) =>
  `${prefix}-${slug.toLowerCase().replace(/[^a-z0-9]+/g, "-")}`;

const galleryId = (slug: string) => docId("gallery", slug);
const filmId = (slug: string) => docId("film", slug);
const seriesId = (slug: string) => docId("series", slug);

/** Every page that has a grid of pictures, keyed by the manifest's `page`. */
const GALLERIES: { slug: string; title: string }[] = [
  { slug: "home", title: "Home" },
  { slug: "portfolio", title: "Portfolio" },
  { slug: "human", title: "Human" },
  { slug: "film", title: "Film index" },
  { slug: "wtf", title: "WTF? (about page)" },
  { slug: "247", title: "24/7 — stills" },
  { slug: "itrd", title: "Into The Rabbit Den — stills" },
  { slug: "intro", title: "Intro — stills" },
  { slug: "insane", title: "Insane — stills" },
  { slug: "eloise", title: "Eloise — stills" },
  { slug: "anticipation", title: "Anticipation — stills" },
  { slug: "better", title: "Better — stills" },
  { slug: "imsrry", title: "I'm Sorry I'm Sorry — stills" },
];

const SERIES = {
  slug: "itrd",
  title: "Into The Rabbit Den",
  logline:
    "A kid on the run collides with a group of teenage serial killers road-tripping across America.",
  platform: "vimeo" as const,
  videoId: "983418812",
  /** Running order. Drives the episode list on the series document. */
  episodes: ["intro", "insane", "eloise", "anticipation", "better"],
};

interface SeedFilm {
  slug: string;
  title: string;
  platform: "youtube" | "vimeo";
  videoId: string;
  synopsis: string;
  episodeNumber?: number;
  series?: string;
}

const FILMS: SeedFilm[] = [
  {
    slug: "247",
    title: "24/7",
    platform: "youtube",
    videoId: "kiHwIIGQpr4",
    // The live site reads "udnerwolrd" — corrected here. Confirm with Rion.
    synopsis:
      "In a fractured timeline where peril skulks in every shadow, Nic Suarez navigates a treacherous criminal underworld to save a girl caught at the center of it.",
  },
  {
    slug: "intro",
    title: "Intro (Ep 1)",
    platform: "youtube",
    videoId: "9j2iHrU_qMg",
    synopsis: "An exploration of addiction, love, sex, and murder…",
    episodeNumber: 1,
    series: SERIES.slug,
  },
  {
    slug: "insane",
    title: "Insane (Ep 2)",
    platform: "youtube",
    videoId: "MRcsR7bwdSI",
    synopsis: "An exploration of addiction, love, sex, and murder…",
    episodeNumber: 2,
    series: SERIES.slug,
  },
  {
    slug: "eloise",
    title: "Eloise (Ep 3)",
    platform: "youtube",
    videoId: "x0zII7KLjhI",
    synopsis: "An exploration of addiction, love, sex, and murder…",
    episodeNumber: 3,
    series: SERIES.slug,
  },
  {
    slug: "anticipation",
    title: "Anticipation (Ep 4)",
    platform: "youtube",
    videoId: "IQDgpyq6vVE",
    synopsis: "An exploration of addiction, love, sex, and murder…",
    episodeNumber: 4,
    series: SERIES.slug,
  },
  {
    slug: "better",
    title: "Better (Ep 5)",
    platform: "youtube",
    videoId: "kDaqe5zTAUY",
    synopsis: "An exploration of addiction, love, sex, and murder…",
    episodeNumber: 5,
    series: SERIES.slug,
  },
  {
    slug: "imsrry",
    title: "I'm Sorry I'm Sorry",
    platform: "youtube",
    videoId: "dhyVJTDR_PE",
    synopsis: "Alcoholism, responsibility, and running late.",
  },
];

/* -------------------------------------------------------------------------- */
/* The run                                                                    */
/* -------------------------------------------------------------------------- */

async function seed() {
  console.log(`Seeding ${projectId}/${dataset}\n`);

  // 1. Galleries first — films point at them.
  for (const { slug, title } of GALLERIES) {
    await client.createIfNotExists({
      _id: galleryId(slug),
      _type: "gallery",
      title,
      slug: { _type: "slug", current: slug },
      media: [],
    });
  }
  console.log(`  ${GALLERIES.length} galleries`);

  // 2. The series, without its episodes — the films do not exist yet.
  await client.createIfNotExists({
    _id: seriesId(SERIES.slug),
    _type: "series",
    title: SERIES.title,
    slug: { _type: "slug", current: SERIES.slug },
    logline: SERIES.logline,
    platform: SERIES.platform,
    videoId: SERIES.videoId,
    stills: { _type: "reference", _ref: galleryId(SERIES.slug) },
    episodes: [],
  });
  console.log(`  1 series`);

  // 3. The films, each pointing at its stills and, for episodes, its series.
  for (const film of FILMS) {
    await client.createIfNotExists({
      _id: filmId(film.slug),
      _type: "filmProject",
      title: film.title,
      slug: { _type: "slug", current: film.slug },
      platform: film.platform,
      videoId: film.videoId,
      synopsis: film.synopsis,
      stills: { _type: "reference", _ref: galleryId(film.slug) },
      ...(film.series
        ? { series: { _type: "reference", _ref: seriesId(film.series) } }
        : {}),
      ...(film.episodeNumber ? { episodeNumber: film.episodeNumber } : {}),
    });
  }
  console.log(`  ${FILMS.length} films`);

  // 4. Running order, only while the list is still untouched.
  const existing = await client.fetch<{ episodes?: unknown[] } | null>(
    `*[_id == $id][0]{episodes}`,
    { id: seriesId(SERIES.slug) },
  );
  if (!existing?.episodes?.length) {
    await client
      .patch(seriesId(SERIES.slug))
      .set({
        episodes: SERIES.episodes.map((slug) => ({
          _type: "reference",
          _key: slug,
          _ref: filmId(slug),
        })),
      })
      .commit();
    console.log(`  ${SERIES.episodes.length} episodes ordered`);
  } else {
    console.log(`  episode order left alone (already set)`);
  }

  // 5. The two one-of-a-kind pages.
  await client.createIfNotExists({
    _id: "siteSettings",
    _type: "siteSettings",
    title: "Rion Ezra — Director, Producer, Photographer",
    description:
      "Rion Ezra is a director, producer and photographer based in Los Angeles. Film and stills.",
  });

  // The bio is Rion's own copy, lifted verbatim from the live /wtf page. The
  // second sentence there ("Feel free to contact me through …") is not seeded:
  // /wtf renders that line from the structured `email` and `instagramHandle`
  // fields below, so the address lives in one place and stays editable.
  await client.createIfNotExists({
    _id: "about",
    _type: "about",
    title: "RION EZRA",
    bio: [
      {
        _type: "block",
        _key: "bio0",
        style: "normal",
        markDefs: [],
        children: [
          {
            _type: "span",
            _key: "bio0s0",
            marks: [],
            text: "Rion Ezra is a freelance Director, Producer, and Photographer living in Los Angeles, CA.",
          },
        ],
      },
    ],
    email: "rion@rionezra.com",
    instagramHandle: "rionofphoenix",
  });
  console.log(`  2 singletons\n`);

  console.log("Done. Open /studio to fill in the thumbnails and the bio.");
}

seed().catch((error: unknown) => {
  console.error(error);
  process.exit(1);
});
