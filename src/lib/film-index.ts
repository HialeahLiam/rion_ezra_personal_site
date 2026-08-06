/**
 * How `/film` was laid out on the live site.
 *
 * None of this is derivable from the Sanity documents — it is the shape of the
 * old page, read off its markup, kept in one place so the port can reproduce it
 * and so a future editor can see what is a decision and what is data.
 */

/** The reel at the top of the page. 24/7 on the live site. */
export const FEATURED_SLUG = "247";

/**
 * Which frame stands for each film in the LATEST WORK list on `/film`.
 *
 * These are not derivable from the data. The `film` gallery is 25 items in DOM
 * order; the live page uses the first 18 as a motion band above FEATURED and
 * then reuses eight of them — seven from the tail, plus one screenshot from the
 * band — as the thumbnails for the eight links. The mapping below was read off
 * the live page's markup in that order and is the only record of it.
 *
 * Keys are `assetKey` (`<uuid8>_<filename>`), never the basename: filenames
 * repeat across pages, and matching on `Better.gif` alone would collide.
 *
 * Seven of the eight are converted GIFs and render as looping video, which is
 * the point — this is the film index, and the thumbnails move. If Rion sets a
 * `poster` on a film in the Studio, the page prefers that instead.
 */
export const FILM_THUMBNAIL_KEYS: Record<string, string> = {
  "247": "68494aef_Pg8+%284%29.gif",
  itrd: "b7cb36dd_Screenshot+2024-06-19+at+11.42.16+AM.jpg",
  intro: "2ad79beb_Intro.gif",
  insane: "38ec1c56_Insane+2.gif",
  eloise: "c83e1deb_Eliose+3+%281%29.gif",
  anticipation: "ca97d626_Anticipation+2.gif",
  better: "1fd954bb_Better+2.gif",
  imsrry: "a5c10e83_Im+Srry+1.gif",
};

/**
 * The eight thumbnails are drawn from the same gallery that supplies the motion
 * band, so the band would otherwise show them twice. Everything listed above
 * except `itrd`'s screenshot sits in the gallery's tail; the screenshot is
 * genuinely used in both places on the live site, so it stays in the band.
 */
export const FILM_BAND_EXCLUDED_KEYS = new Set(
  Object.entries(FILM_THUMBNAIL_KEYS)
    .filter(([slug]) => slug !== "itrd")
    .map(([, key]) => key),
);

/** Running order of the LATEST WORK list, as it stands on the live site. */
export const LATEST_WORK_ORDER = [
  "247",
  "itrd",
  "intro",
  "insane",
  "eloise",
  "anticipation",
  "better",
  "imsrry",
];

/**
 * Per-page presentation on the film detail pages, measured off the live site
 * at a 1504px viewport. Every page is black with off-white type, but each has
 * its own title color and title size (the live site shrinks the title to fit
 * one line, so the size varies with the length), and the two collage stills
 * at the top sit at fixed positions. Values are px at 1504 — divide by 15.04
 * for vw.
 */
export type FilmPageStyle = {
  /** The title's own color — green for 24/7, dark red for the episodes. */
  titleColor: string;
  /** Font size in px at 1504. */
  titlePx: number;
  /** Page-coordinate y of the title. */
  titleTop: number;
  /** Page-coordinate y of the synopsis block. */
  synopsisTop: number;
  /** Page-coordinate y of the embed. All embeds are 1035×585, centered. */
  embedTop: number;
  /** [x, y, width] of the two collage stills — the gallery's first two. */
  collage: [[number, number, number], [number, number, number]];
};

const EPISODE_COLLAGE: FilmPageStyle["collage"] = [
  [874, 194, 570],
  [583, 364, 396],
];

export const FILM_PAGE_STYLE: Record<string, FilmPageStyle> = {
  "247": {
    titleColor: "#2ADE15",
    titlePx: 61.12,
    titleTop: 465,
    synopsisTop: 551,
    embedTop: 918,
    collage: [
      [874, 264, 570],
      [525, 410, 454],
    ],
  },
  intro: {
    titleColor: "#801605",
    titlePx: 44.1,
    titleTop: 544,
    synopsisTop: 632,
    embedTop: 1010,
    collage: EPISODE_COLLAGE,
  },
  insane: {
    titleColor: "#801605",
    titlePx: 40,
    titleTop: 544,
    synopsisTop: 632,
    embedTop: 1092,
    collage: EPISODE_COLLAGE,
  },
  eloise: {
    titleColor: "#801605",
    titlePx: 41.4,
    titleTop: 544,
    synopsisTop: 632,
    embedTop: 1092,
    collage: EPISODE_COLLAGE,
  },
  anticipation: {
    titleColor: "#801605",
    titlePx: 27.3,
    titleTop: 544,
    synopsisTop: 594,
    embedTop: 1054,
    collage: EPISODE_COLLAGE,
  },
  better: {
    titleColor: "#801605",
    titlePx: 38.9,
    titleTop: 544,
    synopsisTop: 632,
    embedTop: 1092,
    collage: EPISODE_COLLAGE,
  },
  imsrry: {
    titleColor: "#3B7A03",
    titlePx: 25.6,
    titleTop: 548,
    synopsisTop: 594,
    embedTop: 1054,
    collage: EPISODE_COLLAGE,
  },
};
