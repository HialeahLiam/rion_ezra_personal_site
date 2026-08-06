import type { Metadata } from "next";
import Marquee from "@/components/Marquee";
import MediaItem from "@/components/MediaItem";
import Section from "@/components/Section";
import { toMediaProps } from "@/lib/media";
import { getGalleryBySlug } from "@/lib/sanity";

export const metadata: Metadata = {
  alternates: { canonical: "/" },
};

export default async function HomePage() {
  const gallery = await getGalleryBySlug("home");

  // `home` holds exactly one item: the 2500×2000 photograph of a phone showing
  // "RION EZRA". It is the only imagery on this page, so the composition below
  // is built around it rather than degrading gracefully without it.
  const hero = gallery?.media?.[0]
    ? toMediaProps(gallery.media[0], { sizes: "(max-width: 768px) 78vw, 46vw", priority: true })
    : null;

  return (
    <>
      <h1 className="sr-only">Rion Ezra — Director, Producer, Photographer</h1>

      <Section band="bg" className="pt-16 pb-20 md:pt-24 md:pb-28">
        <p className="text-right font-accent text-[18px] tracking-ui text-ink uppercase md:text-[30px]">
          Director | Producer | Photographer
        </p>
      </Section>

      {/* The overlap. Two bands, and the photograph crosses the seam between
          them: it is the first child of the lower band, pulled up by a negative
          margin and lifted above the marquee with z-index. Confirmed with Rion
          that this is a static composition — there is no parallax, no scroll
          listener, and the image does not move. */}
      {/* `relative z-0` is not decoration. The marquee track carries
          `will-change: transform`, which promotes it to its own compositing
          layer and paints it above the image's `z-10` while the band itself is
          unpositioned. Positioning both puts them in the same stacking context,
          where z-index decides and the image wins. */}
      <Section band="surface" padded={false} className="relative z-0">
        <Marquee text="ERROR 404:" />
      </Section>

      {/* `flow-root` is load-bearing. Without it the image's negative margin
          collapses through its parent and drags the whole band — background and
          all — up over the marquee, hiding the thing the image is meant to sit
          on top of. With it, only the image moves. */}
      <Section band="bg" className="flow-root pb-24">
        {hero ? (
          <div className="relative z-10 -mt-[14vw] w-[78%] md:-mt-[9vw] md:w-[46%]">
            <MediaItem {...hero} />
          </div>
        ) : null}
      </Section>
    </>
  );
}
