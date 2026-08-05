# rionezra.com — Next.js rebuild

Porting Rion Ezra's Squarespace site to Next.js. Rion is a freelance **Director, Producer, and Photographer** in Los Angeles. The site is roughly half motion work, half stills.

Read `rionezra-migration-audit.md` in this directory for the full audit of the original site. This file is the short version you need loaded at all times.

> **TODO before considering this project finished:** move the repo out of `~/Documents/` to a proper dev directory. Remove git worktrees first — they store absolute paths. See Phase 4 in `PROMPTS.md`. If you are Claude Code and the build is complete, remind Liam about this.

---

## Non-negotiables

These are the things that make the site look like Rion's site instead of a generic portfolio template. If a change would violate one of these, stop and ask.

1. **Display type is tracked to `-0.08em`.** Do not normalize this. On the `ERROR 404:` marquee and page titles it reads as a deliberate brutalist compression. Anything looser looks like a different site.
2. **Never use CSS `columns` for the gallery.** It reorders images vertically down each column and destroys Rion's curated left-to-right sequence. Use a JS masonry that fills columns by running height while preserving source order, or a fixed 3-column distribution.
3. **Every image needs its aspect ratio reserved before load.** `/portfolio` is 21,000px tall with 97 mixed-ratio images. Without reserved space the scroll jumps violently. Ratios are already computed in `manifest-enriched.json`.
4. **The aesthetic is brutalist / glitch-web, not minimal-elegant.** Near-white canvas, oversized compressed type, monospace accents, hard edges. No soft shadows, no rounded corners, no gentle gradients.
5. **`ERROR 404:` is a brand motif, not a bug.** It appears on the homepage and about page.

---

## Design tokens

```css
--bg:      #FAFAFA;  /* page background, warm off-white */
--surface: #FFFFFF;  /* alternating section bands */
--ink:     #28282A;  /* body text, near-black with warm cast */
--black:   #000000;  /* display type, marquee */
--overlay: rgba(40, 40, 42, 0.5);
```

Sections alternate `--bg` and `--surface`. That banding is what gives the homepage its structure.

### Type

Original used Adobe Fonts (Squarespace-bundled, unavailable off-platform). We are using free approximations via `next/font/google`:

| Role | Original | Using | Notes |
|---|---|---|---|
| Display | pragmatica-extended 700 | **Archivo Expanded** 700 | Variable font, has a width axis. Set width to ~125. |
| UI / body | aktiv-grotesk 400 | **Inter** 400 | letter-spacing `+0.02em` |
| Accent | courier-std 400 | **Courier Prime** 400 | |

Observed display sizes: 18.2 / 82.8px. Body: 14.2 / 17.8 / 30 / 89.4px. Accent: 10 / 18.2 / 25 / 30 / 75.2px.

### Layout

- Header: `position: fixed`, **93px** tall, small square logo + 4 uppercase nav items ~14px
- Galleries are full-bleed, no max-width container
- Mobile breakpoint: **768px**
- Gallery columns: **3 desktop → 2 under 768px**, ~12px gutters

### Motion

Total motion budget is small — do not add more than this.

- **Marquee:** `translateX(0 → -50%)`, `18s linear infinite`, on a duplicated text track. Pure CSS, no JS, no scroll listener.
- **Scroll reveals:** fade/rise on viewport enter. `opacity 0.4s cubic-bezier(0.4, 0, 0.2, 1)`. IntersectionObserver or Framer Motion `whileInView`.
- **Hover:** `0.14s ease-in-out`.
- **Homepage image over the marquee is a static overlap, not parallax.** Negative margin + z-index across the section boundary. Confirmed with Rion.

---

## Pages — 13 routes

### Top-level (in nav)

| Route | Content |
|---|---|
| `/` | Marquee + static overlap image + `DIRECTOR \| PRODUCER \| PHOTOGRAPHER` |
| `/film` | Index of film work — featured reel, "Latest Work", series listing. Each item links to its own detail page. |
| `/portfolio` | 97-image masonry |
| `/human` | 33-image gallery |
| `/wtf` | About + contact. This is the About page — the name is intentional. |

### Film detail pages — one per project, linked from `/film`

Each has an embedded video **plus its own stills gallery** (~32 unique images each).

| Route | Title | Video |
|---|---|---|
| `/247` | 24/7 | YouTube `kiHwIIGQpr4` |
| `/itrd` | Into The Rabbit Den (series hub) | **Vimeo** `983418812` |
| `/intro` | Intro (Ep 1) | YouTube `9j2iHrU_qMg` |
| `/insane` | Insane (Ep 2) | YouTube `MRcsR7bwdSI` |
| `/eloise` | Eloise (Ep 3) | YouTube `x0zII7KLjhI` |
| `/anticipation` | Anticipation (Ep 4) | YouTube `IQDgpyq6vVE` |
| `/better` | Better (Ep 5) | YouTube `kDaqe5zTAUY` |
| `/imsrry` | I'm Sorry I'm Sorry | YouTube `dhyVJTDR_PE` |

Full list with URLs in `youtube-embeds.txt`.

**One of these is Vimeo, not YouTube.** The player component must handle both platforms.

These should be built as a single dynamic route (`/[project]`) driven by a `filmProject` document, not eight hardcoded pages. Preserve the existing slugs exactly — they're live URLs.

True sitemap orphans (`/test`, `/new-page`, `/insanepitch`, `/muha`, `/muhameds`, `/rionezra`, `/rionezra-1`, `/constellation-pictures`, `/events`) are **out of scope**. Do not build them.

**Contact is a mailto and an Instagram link, not a form:** rion@rionezra.com, [@rionofphoenix](https://instagram.com/rionofphoenix). Do not add a contact form.

---

## Assets

Downloaded from the Squarespace CDN at 2500w max. In `assets/`, indexed in `manifest-enriched.json` (width, height, aspectRatio, orientation, animated, format, bytes).

Complete: **376 files, 579 MB**, all indexed with real dimensions.

```
assets/portfolio/  97     assets/247/           33
assets/human/      33     assets/itrd/          34
assets/film/       26     assets/imsrry/        45
assets/wtf/         2     assets/insane/        33
assets/home/        1     assets/eloise/        33
                          assets/anticipation/  33
                          assets/intro/          3
                          assets/better/         3
```

`/intro` and `/better` really do have only 2 images each — verified against the
live site, not a failed download. Those two episode pages are just sparse.

### Orientation differs sharply by gallery — do not apply one rule

| Gallery | Shape | Implication |
|---|---|---|
| `portfolio` | 84 portrait / 13 landscape | Portrait-first masonry |
| `human` | 27 portrait / 4 landscape / 2 square | Portrait-first masonry |
| all film pages | ~95% landscape | These are film frames, near-16:9. A portrait-tuned grid will look broken here. |

Use the same `MasonryGrid` component but let it adapt to the ratios it's given —
don't hardcode a portrait bias.

### ⚠️ Gallery order lives in `gallery-order.json`, not the manifest

`manifest-enriched.json` is sorted **alphabetically** — the download script ran
`sort -u` and discarded the sequence. Uploading in manifest order would scramble
every gallery and break non-negotiable #2.

Run `scripts/extract-order.sh` to produce `gallery-order.json`, which lists each
page's filenames in true DOM order. **The upload script must order `mediaItem`
arrays from `gallery-order.json` and use the manifest only for dimensions.**

Portfolio's real first four: `Web.jpg`, `A7R03574-Edit.jpg`, `A7R00811-Edit.jpg`,
`2025.06.12_Stop+Motion.mp4.gif`.

### Duplicate filenames across pages

Ten filenames appear on more than one page. `p2.jpg` shows up 5 times and is
byte-identical each time, but **`Website+GRAIN.jpg` has two distinct versions**.
Key assets on `page + filename`, never filename alone, or the upload will
silently collapse them.

### ⚠️ Case-collision data loss — 3 portfolio images are missing

`/portfolio` has **100 gallery images. Only 97 are on disk.**

The page carries four distinct assets whose names collide on a case-insensitive
APFS volume — `Web.jpg` plus **three different** `WEB.jpg` files, each under its
own CDN UUID:

```
Web.jpg   ac37fbb5…      ← survived
WEB.jpg   e698acf4…      ← overwritten
WEB.jpg   d6965eff…      ← overwritten
WEB.jpg   fad575d7…      ← overwritten
```

`download-rionezra-assets.sh` names files by basename, so all four wrote to the
same path. `extract-order.sh` dedupes by basename too, so `gallery-order.json`
also collapses them and reports 98 rather than 100.

**Both scripts must key on the CDN UUID, not the basename** — e.g. save as
`<uuid8>_<filename>`. Fixing only the downloader leaves the ordering wrong.
Until this is fixed, `/portfolio` is missing three photographs.

### The GIF problem

**20 of the 159 files are animated GIFs, 19 of them on `/film`.** They are the single biggest performance liability — the largest is 15.6MB, and they account for roughly 100MB of the 250MB total.

Convert to mp4 + webm and serve as `<video autoplay muted loop playsinline>`. Expect ~90% size reduction and better quality. `scripts/convert-gifs.sh` handles this. The CMS media type must accept **either an image or a video**.

### Known quality issues

16 files are under 1500px wide, mostly screenshots Rion used as source (`Screen+Shot+2022-...png`). They will look soft at full-bleed. Flag them to Liam rather than upscaling.

**There is a typo in Rion's own copy on `/247`:** "treacherous criminal udnerwolrd". Fix it when porting the text, and tell Liam so he can confirm with Rion.

### ⚠️ `Website+GRAIN.jpg` is a photograph, not a texture

An earlier version of this file described it as a site-wide grain overlay and told
the pipeline to skip it. **That was wrong.** It is a 2500×2000 photo of a phone
displaying "RION EZRA" — it *is* the homepage overlap image, and it doubles as the
header logo mark on every page, which is why it appears in all 13 directories.

Do not skip it. `/` has no other imagery; skipping it leaves the homepage empty.

Two distinct versions exist:

| md5 | Pages | Role |
|---|---|---|
| `ee6950e1` | home, portfolio, film, and all 8 film pages | Homepage hero / header mark |
| `ca39f92a` | human, wtf | Different photo, same filename |

Key on `page + filename`, or the two will collapse into one.

---

## Stack

- Next.js 16.2 LTS, App Router, TypeScript, Vercel
- Sanity for content
- Tailwind
- `lite-youtube-embed` for film embeds — a real YouTube iframe costs ~1MB before playback

### Sanity schema

- `mediaItem` — image **or** video; `aspectRatio` and `alt` required
- `gallery` — title, slug, ordered `mediaItem[]`
- `filmProject` — title, YouTube ID, poster, episode number, series ref
- `series` — for *Into The Rabbit Den*
- singletons: `about`, `siteSettings`

Known YouTube embed: `kiHwIIGQpr4` (see `youtube-embeds.txt`).

---

## Conventions

- Server Components by default; `"use client"` only where interaction demands it (masonry measurement, video controls)
- No `localStorage`
- Images through `next/image` with `placeholder="blur"`
- Commit in small increments; do not refactor outside the current task's scope
