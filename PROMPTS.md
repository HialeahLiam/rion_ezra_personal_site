# Claude Code build plan — copy-paste prompts

Everything below assumes you're in `~/Documents/rionezra-port` with `CLAUDE.md` at the root, so every session auto-loads the design tokens and constraints.

**Do Phase 0 first and alone.** It creates the files the parallel tracks depend on. Phases 1A/1B/1C then run genuinely in parallel in separate git worktrees. Phase 2 merges and wires up.

---

## Before you start

```bash
cd ~/Documents/rionezra-port
git init && git add -A && git commit -m "Audit, assets, and project context"
brew install ffmpeg          # needed by scripts/convert-gifs.sh
```

You'll also need a Sanity project — see the note at the bottom.

---

## Phase 0 — Foundation (solo, ~15 min)

One terminal. Nothing else can start until this lands.

> Read CLAUDE.md fully before doing anything.
>
> Scaffold a Next.js 16 app at the repo root using the App Router, TypeScript, Tailwind, and ESLint. Use `src/`. Do not overwrite the existing `assets/`, `scripts/`, `CLAUDE.md`, `PROMPTS.md`, `manifest-enriched.json`, or the audit markdown — keep them where they are and add the app around them.
>
> Then set up the foundation only:
>
> 1. Wire the three fonts via `next/font/google` — Archivo (with the Expanded width axis, weight 700) for display, Inter for UI, Courier Prime for accent. Expose them as CSS variables.
> 2. Put the design tokens from CLAUDE.md into `globals.css` as CSS custom properties, and map them into the Tailwind theme so I can write `bg-bg`, `text-ink`, `font-display`, etc.
> 3. Build the fixed 93px header: small square logo slot on the left, then FILM / PORTFOLIO / HUMAN / WTF? in uppercase Inter ~14px. Active route gets an underline. Mobile menu under 768px.
> 4. Create empty placeholder routes for `/`, `/film`, `/portfolio`, `/human`, `/wtf` — just the heading, no content yet.
> 5. Add a `Section` component supporting the alternating `--bg` / `--surface` banding.
>
> Do not build the marquee, the galleries, or any Sanity integration — those are separate tasks. Stop when `npm run dev` renders all five routes with correct fonts, colors, and header.
>
> Commit as "Phase 0: foundation".

**Check before moving on:** display type must look aggressively compressed. If `ERROR 404:` at 82px looks like normal bold sans-serif, the width axis or the `-0.08em` tracking didn't apply. Fix it now — everything downstream inherits it.

---

## Phase 1 — Three parallel tracks

A git worktree is a second folder on disk containing the same repo checked out to a different branch. Three worktrees means three real folders, so three Claude Code sessions can edit files at the same time without overwriting each other.

**Everything in this section is typed into Terminal, not into Claude Code.** Quit Claude Code first (`Ctrl-C` or `/exit`).

**Step 1 — from the main repo, create the three worktrees:**

```bash
cd ~/Documents/rionezra-port
git add -A && git commit -m "Phase 0: foundation"   # must be committed first
git worktree add ../rz-sanity     -b track/sanity
git worktree add ../rz-components -b track/components
git worktree add ../rz-pipeline   -b track/pipeline
```

`assets/` is gitignored, so it will **not** appear in the worktrees. Track 1C needs it — symlink it in:

```bash
ln -s ~/Documents/rionezra-port/assets ~/Documents/rz-pipeline/assets
```

You now have three new sibling folders next to the repo:

```
~/Documents/rionezra-port/     ← main, leave it alone during Phase 1
~/Documents/rz-sanity/
~/Documents/rz-components/
~/Documents/rz-pipeline/
```

**Step 2 — open three Terminal tabs** (`Cmd-T`). In each one, `cd` into a different folder and start Claude Code there:

| Tab | Command | Then paste |
|---|---|---|
| 1 | `cd ~/Documents/rz-sanity && npm install && claude` | prompt **1A** |
| 2 | `cd ~/Documents/rz-components && npm install && claude` | prompt **1B** |
| 3 | `cd ~/Documents/rz-pipeline && npm install && claude` | prompt **1C** |

Each session sees only its own folder, and each prompt tells it which directory it owns. Let all three run to completion.

**Step 3 — merge**, in the Phase 2 section below.

### Simpler alternative

If this feels like more machinery than you want: skip the worktrees, stay in `~/Documents/rionezra-port`, and run 1A → 1B → 1C one after another in a single session. Same result, roughly three times the wall-clock time. Nothing later depends on having used worktrees.

### 1A — Content layer (`sanity/`, `src/lib/sanity/`)

> Read CLAUDE.md fully first.
>
> Build the Sanity content layer. **Only touch `sanity/` and `src/lib/sanity/`** — another session is working in `src/components/` right now.
>
> Schemas:
> - `mediaItem` — either an image or a video, with required `alt` and required numeric `aspectRatio`. Make the either/or explicit in the schema rather than leaving both optional. Add an optional `poster` for videos.
> - `gallery` — title, slug, ordered array of `mediaItem`
> - `filmProject` — title, YouTube ID, poster image, optional episode number, optional reference to `series`
> - `series` — title, slug, ordered `filmProject` references. Seed shape for "Into The Rabbit Den" with 5 episodes: Intro, Insane, Eloise, Anticipation, Better.
> - Singletons: `about` (bio, email, Instagram handle) and `siteSettings` (site title, meta description, logo)
>
> Mount Sanity Studio at `/studio`. Write the client config plus typed GROQ queries in `src/lib/sanity/`: fetch a gallery by slug with all media, fetch all film projects grouped by series, fetch the about singleton.
>
> The studio needs to be usable by a photographer who has never seen a CMS — order fields sensibly, write real descriptions, and set up previews so list views show thumbnails rather than raw IDs.
>
> Commit as "Phase 1A: Sanity content layer".

### 1B — Components (`src/components/`)

> Read CLAUDE.md fully first.
>
> Build presentational components. **Only touch `src/components/`** — another session is working in `sanity/` right now. Every component takes props; none of them fetch data.
>
> 1. `<Marquee>` — repeating text, pure CSS `translateX(0 → -50%)` at `18s linear infinite` on a duplicated track. Props for text, speed, direction. Must respect `prefers-reduced-motion`.
> 2. `<MasonryGrid>` — 3 columns desktop, 2 under 768px, ~12px gutters. **Read the non-negotiable in CLAUDE.md about this: do not use CSS `columns`.** Distribute items across columns by running height while preserving source order, and reserve each item's space from its known aspect ratio so nothing shifts on load.
> 3. `<MediaItem>` — renders either a `next/image` with blur placeholder or, for video, `<video autoplay muted loop playsinline>` with a poster and a webm/mp4 source pair.
> 4. `<LiteYouTube>` — click-to-load facade. Do not ship a real YouTube iframe on page load.
> 5. `<RevealOnScroll>` — IntersectionObserver wrapper, `opacity 0.4s cubic-bezier(0.4, 0, 0.2, 1)`, fires once, respects `prefers-reduced-motion`.
>
> The stills galleries are portrait-heavy (`portfolio` + `human` together: 114 portrait, 17 landscape, 2 square), so tune the grid for tall images — but the film pages are ~95% landscape, so the grid must adapt rather than hardcode a portrait bias.
>
> Build a `/dev/components` route that renders each one with sample props so I can look at them in isolation. Use real files from `assets/portfolio/` and the ratios in `manifest-enriched.json` for the grid sample — I want to see it against actual content, not placeholders.
>
> Commit as "Phase 1B: components".

### 1C — Asset pipeline (`scripts/`)

> Read CLAUDE.md fully first.
>
> Build the asset pipeline. **Only touch `scripts/`** — other sessions are working in `sanity/` and `src/components/`.
>
> 1. Run the existing `scripts/convert-gifs.sh` on `assets/` and report the size reduction. There are 20 animated GIFs, about 100MB, and they're the biggest performance liability on the site.
> 2. Run `scripts/extract-order.sh` to generate `gallery-order.json`. This is the curated gallery sequence and the single ordering authority. Regenerate `manifest-enriched.json` afterwards with `python3 scripts/enrich-manifest.py`, which follows it.
> 3. Write `scripts/upload-to-sanity.ts` — **orders each gallery's `mediaItem` array from `gallery-order.json`**, and uses `manifest-enriched.json` only for dimensions and aspect ratios. For the 20 converted GIFs, upload the mp4/webm from `assets-video/` plus the poster frame instead of the GIF. Group into `gallery` documents by the manifest's `page` field: portfolio, human, film, wtf, home. Make it idempotent — safe to re-run without creating duplicates. Read credentials from env vars, never hardcode.
> 3. Write `scripts/audit-assets.ts` — flags the 12 files under 1500px wide and anything over 5MB after conversion, as a checklist for Rion.
>
> Do **not** skip `Website+GRAIN.jpg` — it's the homepage hero photo and the header
> logo mark, not a grain texture. It must upload. It does, however, sit at index 0
> of every page's `gallery-order.json` array because the header precedes the
> gallery in the DOM, so drop index 0 when building the 12 non-`home` galleries.
>
> Do not run the upload yet; I'll supply the token. Commit as "Phase 1C: asset pipeline".

---

## Phase 2 — Integration (solo)

Quit all three Claude Code sessions. Then in Terminal, back in the main repo:

```bash
cd ~/Documents/rionezra-port
git merge track/sanity track/components track/pipeline
```

Because the three tracks owned different directories, this should merge cleanly. If it doesn't, start `claude` in the main repo and say "resolve these merge conflicts" — it can see both sides.

Then clean up the worktrees:

```bash
git worktree remove ../rz-sanity
git worktree remove ../rz-components
git worktree remove ../rz-pipeline
```

Then one session:

> Read CLAUDE.md fully first. Phases 0, 1A, 1B and 1C are merged: foundation, Sanity layer, components, pipeline.
>
> Content is already in Sanity: 367 mediaItems across 13 galleries, verified in Rion's curated order. Wire the pages using the existing components and GROQ queries. Do not rewrite the components — if one needs a change, change it in place and tell me why.
>
> **Five top-level routes:**
>
> - `/` — Marquee with `ERROR 404:` plus the static overlap image (negative margin + z-index across the section boundary, **not** parallax) and `DIRECTOR | PRODUCER | PHOTOGRAPHER` right-aligned above the fold. The image is the `home` gallery's single item.
> - `/portfolio` — MasonryGrid, 99 items, portrait-heavy
> - `/human` — same grid, 32 items, portrait-heavy
> - `/film` — index of the film work: featured reel, "Latest Work", the Into The Rabbit Den series. Each project links to its own detail page.
> - `/wtf` — About: bio, mailto rion@rionezra.com, Instagram @rionofphoenix, and the ERROR 404 marquee. No contact form.
>
> **Plus 8 film detail routes** — build as ONE dynamic route `/[project]`, not eight pages. Slugs are live URLs and must be preserved exactly: `247`, `itrd`, `intro`, `insane`, `eloise`, `anticipation`, `better`, `imsrry`. Each renders its video, its synopsis, and its own stills gallery. See `film-projects.json` for titles, video IDs, episode numbers, and synopses.
>
> **`/itrd` is Vimeo, every other film is YouTube.** The player must handle both. Film stills are ~95% landscape, unlike `/portfolio` and `/human` — don't force a portrait-tuned grid on them.
>
> Also style `/_not-found` — `ERROR 404:` is the site's brand motif, so that page should use the marquee rather than Next's default.
>
> Then add metadata per route, `sitemap.ts`, `robots.ts`, and Open Graph images.
>
> Commit as "Phase 2: pages wired".

### Phase 3 — Ship

> Audit before launch: run Lighthouse on `/portfolio` and `/film` and report scores. `/portfolio` is a 99-image page — verify images are lazy-loaded below the fold, that no layout shift occurs on scroll (CLS should be ~0), and that no full YouTube iframe loads before click. Fix what you find, then set up `next.config` redirects mapping every old Squarespace path to its new route.

---

## ⚠️ Phase 4 — Relocate the repo (do this last)

**Move this repo out of `~/Documents/` once the build is finished.** It only lives there because that's where the asset download landed. Somewhere like `~/dev/rionezra` is a better home.

Remove any worktrees first — they store absolute paths and will break:

```bash
git worktree list
git worktree remove ../rz-sanity
git worktree remove ../rz-components
git worktree remove ../rz-pipeline
git worktree prune

mv ~/Documents/rionezra-port ~/dev/rionezra
```

Nothing else in the repo is path-dependent. Re-run `npm install` if you've moved across machines.

---

## About the Sanity account

**Create the project under Rion's own email, not yours,** then add yourself as an administrator. Sanity ownership transfers are possible but tedious, and this is his business — if he ever moves on from you as a developer, the CMS should already be in his name. It costs nothing extra and takes two minutes at signup.

Free tier covers this comfortably: 3 users, 10GB bandwidth, 5GB assets. The site is ~250MB before GIF conversion and well under after.

Once he's created it, you need:

```
NEXT_PUBLIC_SANITY_PROJECT_ID=
NEXT_PUBLIC_SANITY_DATASET=production
SANITY_API_WRITE_TOKEN=          # for the upload script only, never client-side
```

---

## Where you have to look, not delegate

Three things Claude Code will get plausibly wrong in a way that passes review but loses the site's character:

1. **Display type tracking.** Models normalize aggressive negative tracking toward something safer. Check `ERROR 404:` at 82px after Phase 0.
2. **Masonry ordering.** If it reached for CSS `columns`, the image sequence is silently wrong — Rion's curation reads left-to-right, and `columns` reads top-to-bottom per column.
3. **Marquee speed.** 18s per loop is a measured value from the live site. Easy to "improve" into something faster and more generic.
