import { defineQuery } from "next-sanity";

/* -------------------------------------------------------------------------- */
/* Projection fragments                                                       */
/* -------------------------------------------------------------------------- */

/**
 * Image + the metadata `next/image` needs: the LQIP string for
 * `placeholder="blur"` and the real pixel dimensions.
 */
const IMAGE = /* groq */ `{
  asset->{
    _id,
    url,
    "lqip": metadata.lqip,
    "width": metadata.dimensions.width,
    "height": metadata.dimensions.height
  },
  hotspot
}`;

/**
 * A gallery entry. `aspectRatio` comes from the document, not from the asset —
 * it is filled in from `manifest-enriched.json` at upload time and is what the
 * masonry grid reserves space with.
 */
const MEDIA_ITEM = /* groq */ `{
  _id,
  kind,
  alt,
  aspectRatio,
  "assetKey": source.filename,
  image ${IMAGE},
  video{
    "mp4": mp4.asset->{url, mimeType},
    "webm": webm.asset->{url, mimeType}
  },
  poster ${IMAGE}
}`;

const FILM_PROJECT = /* groq */ `{
  _id,
  title,
  "slug": slug.current,
  platform,
  videoId,
  synopsis,
  episodeNumber,
  poster ${IMAGE},
  stills->{"slug": slug.current, title},
  // Two fields only. A series projects its episodes with this same fragment,
  // so anything deeper here would recurse.
  series->{"slug": slug.current, title}
}`;

/* -------------------------------------------------------------------------- */
/* Queries                                                                    */
/* -------------------------------------------------------------------------- */

/**
 * One gallery with every media item resolved, in the order Rion arranged them.
 *
 * `media[]->` dereferences in place, so source order is preserved — which the
 * left-to-right curation depends on.
 */
export const GALLERY_BY_SLUG_QUERY = defineQuery(/* groq */ `
  *[_type == "gallery" && slug.current == $slug][0]{
    _id,
    title,
    "slug": slug.current,
    "media": media[]-> ${MEDIA_ITEM}
  }
`);

/** Every gallery slug, for `generateStaticParams`. */
export const GALLERY_SLUGS_QUERY = defineQuery(/* groq */ `
  *[_type == "gallery" && defined(slug.current)].slug.current
`);

/**
 * The whole film index in one round trip: each series with its episodes in
 * order, plus the films that do not belong to a series.
 *
 * A film links to its series and the series lists its episodes — two sides of
 * the same fact, and an editor can set one without the other. `standalone`
 * checks both, so a half-linked episode is never listed twice on `/film`.
 */
export const FILM_INDEX_QUERY = defineQuery(/* groq */ `{
  "series": *[_type == "series"] | order(title asc){
    _id,
    title,
    "slug": slug.current,
    logline,
    platform,
    videoId,
    poster ${IMAGE},
    stills->{"slug": slug.current, title},
    "episodes": episodes[]-> ${FILM_PROJECT}
  },
  "standalone": *[
    _type == "filmProject"
    && !defined(series)
    && !(_id in *[_type == "series"].episodes[]._ref)
  ] | order(title asc) ${FILM_PROJECT}
}`);

/** A single film project by its slug — the `/[project]` detail route. */
export const FILM_PROJECT_BY_SLUG_QUERY = defineQuery(/* groq */ `
  *[_type == "filmProject" && slug.current == $slug][0] ${FILM_PROJECT}
`);

/** A series by its slug. `/itrd` is a series hub, not a film project. */
export const SERIES_BY_SLUG_QUERY = defineQuery(/* groq */ `
  *[_type == "series" && slug.current == $slug][0]{
    _id,
    title,
    "slug": slug.current,
    logline,
    platform,
    videoId,
    poster ${IMAGE},
    stills->{"slug": slug.current, title},
    "episodes": episodes[]-> ${FILM_PROJECT}
  }
`);

/** Every film-detail slug — projects and series hubs together. */
export const FILM_SLUGS_QUERY = defineQuery(/* groq */ `
  *[_type in ["filmProject", "series"] && defined(slug.current)].slug.current
`);

export const ABOUT_QUERY = defineQuery(/* groq */ `
  *[_type == "about"][0]{
    title,
    bio,
    email,
    instagramHandle,
    portrait ${IMAGE}
  }
`);

export const SITE_SETTINGS_QUERY = defineQuery(/* groq */ `
  *[_type == "siteSettings"][0]{
    title,
    description,
    logo ${IMAGE},
    grainOverlay ${IMAGE}
  }
`);
