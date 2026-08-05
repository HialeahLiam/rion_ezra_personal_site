import { access } from "node:fs/promises";
import path from "node:path";
import type { ReactNode } from "react";
import { notFound } from "next/navigation";
import LiteYouTube from "@/components/LiteYouTube";
import MasonryGrid from "@/components/MasonryGrid";
import Marquee from "@/components/Marquee";
import MediaItem, {
  type MediaImageProps,
  type MediaVideoProps,
} from "@/components/MediaItem";
import RevealOnScroll from "@/components/RevealOnScroll";
import Section from "@/components/Section";
import sampleMedia from "./sample-media.json";

export const metadata = { title: "Components" };

/** The generated samples are all images; only the `video` entry is a video. */
type SampleImage = MediaImageProps & { id: string };

const portfolioItems = sampleMedia.portfolio as SampleImage[];
const filmItems = sampleMedia.film as SampleImage[];
const videoItem = sampleMedia.video as MediaVideoProps & { sourceBytes: number };

/**
 * Component gallery. Every component below is fed real props — actual files
 * from assets/ and the real ratios out of manifest-enriched.json, regenerated
 * by `node scripts/gen-dev-samples.mjs`. Placeholders hide exactly the problems
 * this page exists to surface.
 */
export default async function ComponentsPage() {
  if (process.env.NODE_ENV === "production") notFound();

  const videoReady = await access(
    path.join(process.cwd(), "assets-video"),
  ).then(
    () => true,
    () => false,
  );

  const poster = filmItems[0];

  return (
    <div className="pb-32">
      <Section band="bg" className="pt-10 pb-6">
        <h1 className="type-display text-[38px]">Components</h1>
        <p className="mt-3 max-w-[52ch] font-accent text-[13px] text-ink">
          Phase 1B. Presentational only — every one of these takes props and
          fetches nothing.
        </p>
      </Section>

      <Spec
        band="surface"
        name="<Marquee>"
        note="Pure CSS. Two identical halves, translateX(0 → -50%), 18s linear infinite. No JS, no scroll listener. Freezes flat under prefers-reduced-motion."
      >
        <div className="-mx-5 md:-mx-8">
          <Marquee text="ERROR 404:" />
        </div>
        <p className="mt-6 mb-2 font-accent text-[11px] text-ink/60">
          duration=32 · direction=&quot;right&quot; · accent type
        </p>
        <div className="-mx-5 md:-mx-8">
          <Marquee
            text="DIRECTOR | PRODUCER | PHOTOGRAPHER"
            duration={32}
            direction="right"
            gap="1.5em"
            className="font-accent text-[25px] tracking-ui text-ink"
          />
        </div>
      </Spec>

      <Spec
        band="bg"
        name="<MasonryGrid> — portrait"
        note={`${portfolioItems.length} real /portfolio stills, source order preserved. 3 columns over 768px, 2 under, 12px gutters. Packing is computed on the server from known ratios — no measurement, no client JS. Resize the window to cross the breakpoint.`}
      >
        <div className="-mx-5 md:-mx-8">
          <MasonryGrid items={portfolioItems} />
        </div>
      </Spec>

      <Spec
        band="surface"
        name="<MasonryGrid> — landscape"
        note="The same component on near-16:9 film frames from /247. Nothing in it is tuned for portrait; the packing follows whatever ratios it is handed. Shown at columns={2}, which suits wide frames better than 3."
      >
        <div className="-mx-5 md:-mx-8">
          <MasonryGrid items={filmItems} columns={2} mobileColumns={1} />
        </div>
      </Spec>

      <Spec
        band="bg"
        name="<MediaItem>"
        note="Image branch: next/image, fill, blur placeholder from a 12px base64 preview, box reserved from the aspect ratio before load. Video branch: autoplay muted loop playsinline with webm + mp4."
      >
        <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
          <div>
            <p className="mb-2 font-accent text-[11px] text-ink/60">
              image · aspectRatio {portfolioItems[1].aspectRatio}
            </p>
            <MediaItem {...portfolioItems[1]} sizes="(max-width: 768px) 100vw, 45vw" />
          </div>
          <div>
            <p className="mb-2 font-accent text-[11px] text-ink/60">
              video · aspectRatio {videoItem.aspectRatio} · replaces a{" "}
              {(videoItem.sourceBytes / 1024 / 1024).toFixed(1)}MB GIF
            </p>
            {videoReady ? (
              <MediaItem {...videoItem} />
            ) : (
              <div
                className="flex w-full items-center justify-center border border-ink/20 p-6"
                style={{ aspectRatio: videoItem.aspectRatio }}
              >
                <p className="max-w-[30ch] text-center font-accent text-[12px] text-ink/70">
                  No assets-video/ yet. Install ffmpeg and run
                  scripts/convert-gifs.sh — this cell picks it up on the next
                  reload.
                </p>
              </div>
            )}
          </div>
        </div>
      </Spec>

      <Spec
        band="surface"
        name="<LiteYouTube>"
        note="Click-to-load facade — no iframe exists until you click, and origins are preconnected so the click does not pay for a cold handshake. Handles Vimeo too, which /itrd needs."
      >
        <div className="grid grid-cols-1 gap-8 md:grid-cols-2">
          <div>
            <p className="mb-2 font-accent text-[11px] text-ink/60">
              youtube · kiHwIIGQpr4 · local poster
            </p>
            <LiteYouTube
              videoId="kiHwIIGQpr4"
              title="24/7"
              poster={poster.src}
              blurDataURL={poster.blurDataURL}
              sizes="(max-width: 768px) 100vw, 45vw"
            />
          </div>
          <div>
            <p className="mb-2 font-accent text-[11px] text-ink/60">
              vimeo · 983418812 · no poster (flat facade)
            </p>
            <LiteYouTube
              videoId="983418812"
              title="Into The Rabbit Den"
              platform="vimeo"
            />
          </div>
        </div>
      </Spec>

      <Spec
        band="bg"
        name="<RevealOnScroll>"
        note="IntersectionObserver, fires once, opacity + rise over 0.4s cubic-bezier(0.4, 0, 0.2, 1). Staggered by delay below. Reveals immediately, untransitioned, under prefers-reduced-motion. Scroll it out of view and back — it will not replay."
      >
        <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
          {[0, 120, 240].map((delay) => (
            <RevealOnScroll key={delay} delay={delay}>
              <div className="border border-ink/20 p-8">
                <p className="font-accent text-[13px]">delay={delay}ms</p>
              </div>
            </RevealOnScroll>
          ))}
        </div>
        <div className="mt-3">
          <RevealOnScroll delay={360}>
            <MediaItem
              {...portfolioItems[2]}
              sizes="(max-width: 768px) 100vw, 90vw"
            />
          </RevealOnScroll>
        </div>
      </Spec>
    </div>
  );
}

function Spec({
  name,
  note,
  band,
  children,
}: {
  name: string;
  note: string;
  band: "bg" | "surface";
  children: ReactNode;
}) {
  return (
    <Section band={band} className="border-t border-ink/10 py-12">
      <h2 className="type-display text-[22px]">{name}</h2>
      <p className="mt-2 mb-6 max-w-[70ch] font-accent text-[12px] leading-relaxed text-ink/70">
        {note}
      </p>
      {children}
    </Section>
  );
}
