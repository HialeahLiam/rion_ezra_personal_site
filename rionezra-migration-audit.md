# rionezra.com — Squarespace → Next.js Migration Audit

Captured 2026-08-05 from the live site at 1504px viewport.

---

## 1. What this site actually is

Not a photography portfolio. **Rion Ezra is a freelance Director, Producer, and Photographer in Los Angeles** — the site is roughly half motion work, half stills. This changes the build: you need a video strategy, not just an image pipeline.

Design direction is deliberate and worth preserving: brutalist / glitch-web aesthetic, near-white canvas, oversized tightly-tracked display type, a repeating `ERROR 404:` marquee used as a brand motif, monospace accents. It is not a "clean minimal photographer template," and porting it to one would lose the whole point.

**Site meta title:** `Los Angeles based Photographer and Commercial Director`
**Contact:** rion@rionezra.com · Instagram @rionofphoenix

---

## 2. Page inventory

### Live pages (in nav) — 5 total

| Path | Purpose | Height | Assets |
|---|---|---|---|
| `/` | Landing — marquee + floating scroll image | ~2 screens | 3 images |
| `/film` | Motion work, featured + episodic series | 3,338px | 28 images, 1 YouTube embed |
| `/portfolio` | Main stills masonry gallery | 21,455px | **100 images** |
| `/human` | Second image gallery | 6,866px | 33 images |
| `/wtf` | About + contact | 1,490px | 3 images |

### Orphan pages in sitemap.xml — not linked from nav

`/rionezra`, `/rionezra-1`, `/constellation-pictures`, `/events`, `/new-page`, `/test`, `/insanepitch`, `/muha`, `/muhameds`, `/itrd`

Confirm with Rion which of these are dead drafts vs. unlisted pages he shares by direct link (`/insanepitch` and `/constellation-pictures` read like live pitch decks sent to clients). Dead ones should 410; live ones need porting and redirects.

### Squarespace leftovers

A `/cart` link is present in the footer — Squarespace Commerce is enabled but appears unused. Confirm no orders/products exist before cutover.

---

## 3. Design system

### Typefaces — ⚠️ licensing blocker

All three are **Adobe Fonts (Typekit)**, bundled free with his Squarespace plan. Self-hosting Next.js means that entitlement goes away.

| Role | Family | Usage |
|---|---|---|
| Display | `pragmatica-extended` | 700 weight, 82.8px, letter-spacing **-6.62px** (-0.08em). The `ERROR 404:` marquee and page titles. |
| UI / body | `aktiv-grotesk` | 400, 14.2 / 17.8 / 30 / 89.4px, letter-spacing +0.02em |
| Accent | `courier-std` | 400, 10 / 18.2 / 25 / 30 / 75.2px |

**Three options:**
1. Rion keeps a personal Adobe Fonts subscription (~$25/mo, or included with any Creative Cloud plan he likely already has for Lightroom/Premiere) and you use the Typekit web project embed. Cleanest fidelity.
2. License the fonts directly for self-hosting — Pragmatica Extended from ParaType, Aktiv Grotesk from Dalton Maag. One-time cost, best performance.
3. Free substitutes. Aktiv Grotesk → Inter or Archivo. Courier Std → Courier Prime. Pragmatica Extended is the hard one — closest free match is Archivo Expanded at 700. The extreme negative tracking is doing a lot of the visual work here, so a substitute plus correct tracking gets you ~85% there.

Decide this before building — it affects every layout measurement.

### Color — near-monochrome

```
--bg:          #FAFAFA   /* page background, warm off-white */
--ink:         #28282A   /* body text, near-black with a slight warm cast */
--black:       #000000   /* display type, marquee */
--white:       #FFFFFF   /* alternating section bands */
--overlay:     rgba(40, 40, 42, 0.5)   /* image overlays */
```

Note the two-tone background: sections alternate `#FAFAFA` and `#FFFFFF`. Subtle but it's what gives the homepage its banded structure.

### Layout

- Header: `position: fixed`, **93px** tall, small square logo mark + 4 uppercase nav items in Aktiv Grotesk ~14px
- Content: full-bleed edge-to-edge, no max-width container on galleries
- Mobile breakpoint: **768px** (from the gallery `sizes` attribute)

---

## 4. Galleries and images

### Portfolio grid

- Squarespace **masonry**, JS-positioned (`display:block` with absolutely positioned children — not CSS grid or CSS columns)
- **3 columns desktop → 2 columns under 768px** (`sizes="(max-width:768px) 49.625vw, 32.833vw"`)
- Gutters ~12px, images `object-fit: cover`, `loading="lazy"`
- No captions, no visible titles

### Aspect ratios — genuinely mixed

`1.25, 0.67, 0.77, 0.56, 1.54, 0.80, 1.50, 1.29, 0.68`

True masonry, not a uniform grid. You must store aspect ratio per image in the CMS and reserve layout space, or the 21,000px portfolio page will jump violently during scroll.

### Asset sourcing — good news

Squarespace's CDN exposes srcset up to **2500w**: `100 / 300 / 500 / 750 / 1000 / 1500 / 2500`. So you can pull usable 2500px assets directly as a fallback. Still ask Rion for Lightroom originals for anything he might want printed or displayed larger, but this de-risks the migration — you are not blocked on him.

### Mixed media in the grid

At least one grid item is an **animated GIF exported from an mp4** (`2025.06.12_Stop+Motion.mp4.gif`, 319×568). Squarespace made him do that. In Next.js, serve these as muted autoplay looping `<video>` with a webm/mp4 pair — dramatically smaller and sharper than GIF. Your CMS schema needs a media item that can be *either* image or video.

---

## 5. Motion and interaction

Squarespace's animation system here is lighter than it looks. Concretely:

- **Marquee** — Squarespace native marquee block (`sqs-block-marquee`). JS-driven horizontal scroll, not a CSS keyframe. **Measured speed: ~50% of viewport width per 9s, so a full loop is ~18s, linear, infinite.** Rebuild in pure CSS — duplicate the text track and animate `translateX(0 → -50%)` over `18s linear infinite`. No JS required, and it will run on the compositor instead of the main thread.
- **Scroll-in reveals** — `data-animation-role="image"` on images and `header-element` on header items. This is Squarespace's standard fade/rise-on-enter-viewport. Rebuild with IntersectionObserver or Framer Motion `whileInView`.
- **Transitions found in CSS:**
  - `opacity 0.4s cubic-bezier(0.4, 0, 0.2, 1)` — the main image reveal
  - `opacity 0.1s linear`
  - `background, transform 0.14s ease-in-out` — nav/button hover
  - `padding 0.14s ease-in-out` — header shrink on scroll
- **Homepage composition** — the image over the marquee band is a **static overlap, not parallax** (confirmed with Rion). It's just a negative margin and a z-index crossing the section boundary. Cheap to rebuild and no scroll listener needed.
- **All other motion on the site is source media, not code** — the moving items in the grid are GIFs, and the film work is YouTube embeds. There is no bespoke JS animation to reverse-engineer beyond the marquee.

Net: the motion budget for this port is one CSS marquee plus IntersectionObserver fade-ins. Much smaller than it looks.

---

## 6. Recommended build

Revising my earlier stack advice now that the site turns out to be half motion work:

- **Next.js 16.2 LTS**, App Router, TypeScript, on Vercel
- **Sanity** for content. Schema sketch:
  - `mediaItem` — image *or* video, with `aspectRatio` and `alt` required
  - `gallery` — title, slug, ordered `mediaItem[]`
  - `filmProject` — title, YouTube/Vimeo ID, poster frame, episode number, series ref
  - `series` — for "Into The Rabbit Den" (5 episodes) and similar
  - singletons: `about`, `siteSettings`
- **Video:** keep YouTube embeds for the long-form films (free bandwidth, he already has the channel), but use `lite-youtube-embed` — a real YouTube iframe costs ~1MB before anyone presses play. Self-host only the short loops.
- **Masonry:** CSS `columns` is the cheap route but reorders images vertically, which breaks curated sequencing. For a 100-image curated portfolio use a JS masonry that preserves left-to-right order, or a fixed 3-column layout that distributes by running column height.
- **Contact:** no form exists today, just a mailto and Instagram. Don't add one unless he asks.

### Order of work

1. Settle the font licensing question — blocks everything visual
2. Confirm which orphan pages are live; get the final URL map for 301s
3. Sanity schema + upload one real gallery to validate the model
4. Next.js shell: fixed header, marquee component, homepage composition
5. Masonry gallery tuned on his actual 100 portfolio images
6. `/film` page + series/episode structure
7. About page, metadata, sitemap, redirects
8. Preview deploy → DNS cutover last

---

## 7. Open questions for Rion

1. Which orphan pages are live links he sends to clients?
2. Does he have Adobe Creative Cloud already? (decides the font path)
3. Any Squarespace Commerce orders in history, or is `/cart` vestigial?
4. Does he have Lightroom originals for the 136 images, or do we pull 2500w from the CDN?
5. Is the `ERROR 404:` motif permanent brand, or is he tired of it?
