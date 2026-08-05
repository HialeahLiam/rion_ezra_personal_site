# Sanity content layer

The CMS behind rionezra.com. The Studio is served by Next at **`/studio`** — there is no separate Sanity app to deploy.

```
sanity/
  sanity.config.ts      Studio config: schemas, plugins, singleton rules
  structure.ts          The Studio's left-hand menu
  schemaTypes/          One file per document type
  seed/seed.ts          Creates the document skeleton (galleries, films, series)
src/lib/sanity/         Client, GROQ queries, and the typed fetchers pages use
```

`sanity.config.ts` and `sanity.cli.ts` at the repo root exist because the Sanity CLI looks for them there; both just re-export from here.

## First-time setup

`.env.local` needs:

```
NEXT_PUBLIC_SANITY_PROJECT_ID=mj0y8nnk
NEXT_PUBLIC_SANITY_DATASET=production
```

Then whitelist the dev origin, or the Studio loads and stops at "Connect this Studio to your project":

**sanity.io/manage → mj0y8nnk → API → CORS origins → Add** `http://localhost:3000`, with credentials allowed. Add the Vercel URL the same way when the site deploys.

```bash
npx sanity login    # once, so the CLI can talk to the project
```

`.env*` is gitignored — keep it that way. On Vercel, set the same two variables in the project settings.

Until the project id is set, `/studio` renders setup instructions instead of the Studio, and any page that queries content throws a readable error. Nothing else in the build breaks.

Then, with an **Editor** token from [sanity.io/manage](https://sanity.io/manage):

```bash
SANITY_API_WRITE_TOKEN=sk... npm run seed
```

That creates the 13 galleries, the 8 film pages, Into The Rabbit Den with its 5 episodes in order, and the two singletons. It is additive — re-running never overwrites something edited in the Studio. Pictures come later, from `scripts/upload-to-sanity.ts` (Phase 1C).

## The document types

| Type | What it is |
|---|---|
| `mediaItem` | One picture, or one short looping clip. Has a required `alt` and a required `aspectRatio`. |
| `gallery` | An ordered list of `mediaItem` references — one per page that shows a grid. |
| `filmProject` | One film: video, thumbnail, synopsis, its stills gallery, and optionally which series it belongs to. |
| `series` | Into The Rabbit Den. Its own video and stills, plus the episodes in running order. |
| `about` | The `/wtf` page. Singleton. |
| `siteSettings` | Title, meta description, logo, grain texture. Singleton. |

### mediaItem is either/or, not both

`kind` is `image` or `video`. The other fields hide and un-require themselves accordingly — an image entry cannot be saved without an image, a video entry cannot be saved without an MP4. The 20 animated GIFs from the old site become `video` entries with a poster frame.

### aspectRatio is not decoration

`/portfolio` is 21,000px of mixed-ratio images. The grid reserves each slot's height from `aspectRatio` before the file loads, which is the only reason scrolling it does not jump. It is required, it is prefilled from `manifest-enriched.json` at upload time, and it should only be edited if a file has been re-cropped.

### Galleries hold references, not embedded images

Ten filenames appear on more than one page, and `p2.jpg` on five. References mean one document per real file, reused across galleries. The upload script keys documents on **page + filename**, not filename alone — two of the duplicates are genuinely different pictures with the same name.

### The series link exists on both sides

A film points at its series; the series lists its episodes in order. The list on the series document is what sets the running order — the back-reference is only for showing "Into The Rabbit Den, ep. 3" on the film's own page. `FILM_INDEX_QUERY` checks both sides, so a half-linked episode never shows up twice on `/film`.

### Both video platforms

`/itrd` is on Vimeo; everything else is on YouTube. Both `filmProject` and `series` carry `platform` + `videoId`, and the player component switches on `platform`.

## Querying from the app

Pages import from `@/lib/sanity` and nothing deeper:

```ts
import { getGalleryBySlug, getFilmIndex, getAbout } from "@/lib/sanity";

const gallery = await getGalleryBySlug("portfolio");
const { series, standalone } = await getFilmIndex();
const about = await getAbout();
```

All of these are server-only. Fetch in a Server Component and pass the result down as props — the presentational components take data, they never go and get it.

Results are cached with tags (`gallery:portfolio`, `film`, `about`, …), so a Sanity webhook can later invalidate one page instead of the whole site. Until that webhook exists, content refreshes on a 60-second revalidate.

`about.bio` is Portable Text. Rendering it needs `@portabletext/react`, which is not installed yet — add it when the `/wtf` page gets built.

## Studio notes

- **Vision**, the query playground, is only mounted in development. Rion never sees it.
- The two singletons open straight into their form, cannot be deleted or duplicated, and are missing from the global create menu.
- Every list view shows a thumbnail and a plain-language subtitle. `gallery.cover` exists purely so a gallery has something to show in that list — it is optional, and the upload script sets it.
- **All media → Missing a description** is the working list for alt text.
