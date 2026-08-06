import type { Metadata } from "next";
import Marquee from "@/components/Marquee";
import MediaItem from "@/components/MediaItem";
import Section from "@/components/Section";
import { toMediaProps } from "@/lib/media";
import { getGalleryBySlug } from "@/lib/sanity";

export const metadata: Metadata = {
  alternates: { canonical: "/" },
};

/**
 * The homepage is one composition, measured off the live site at a 1504px
 * viewport and expressed in vw so it scales the way Squarespace's fluid grid
 * does. Reference values (page coordinates, minus the fixed 93px header):
 *
 *   hero image     top 199px  left 257px  width 584px
 *   roles line     18.2px display type, right edge 178px from the right,
 *                  baseline 13px above the white band
 *   marquee band   top 517px, 308px tall, 82.8px type on a 116px line
 *
 * Divide by 15.04 for the vw values below.
 */
export default async function HomePage() {
  const gallery = await getGalleryBySlug("home");

  // `home` holds exactly one item: the 2500×2000 photograph of a phone showing
  // "RION EZRA". It is the only imagery on this page, so the composition below
  // is built around it rather than degrading gracefully without it.
  const hero = gallery?.media?.[0]
    ? toMediaProps(gallery.media[0], { sizes: "39vw", priority: true })
    : null;

  return (
    <>
      <h1 className="sr-only">Rion Ezra — Director, Producer, Photographer</h1>

      <div className="relative">
        {/* Empty canvas above the marquee band. The roles line sits at its
            bottom edge, right of center — not at the top of the page. */}
        <div className="relative h-[34.375vw]">
          <p
            className="type-display absolute right-[11.835vw] bottom-[0.864vw]"
            style={{ fontSize: "max(11px, 1.21vw)", lineHeight: 1 }}
          >
            Director | Producer | Photographer
          </p>
        </div>

        {/* The white band. The only surface-colored block on the page. */}
        <Section band="surface" padded={false} className="relative z-0 py-[6.383vw]">
          <Marquee
            text="ERROR 404:"
            className="type-display"
            style={{ fontSize: "5.504vw", lineHeight: "7.705vw" }}
          />
        </Section>

        {/* The photograph crosses the seam into the marquee band. Confirmed
            with Rion that this is a static composition — no parallax, no
            scroll listener. Absolutely positioned over both bands; z-10 wins
            over the band's z-0 because both live in this stacking context. */}
        {hero ? (
          <div className="absolute top-[13.231vw] left-[17.088vw] z-10 w-[38.83vw]">
            <MediaItem {...hero} />
          </div>
        ) : null}
      </div>
    </>
  );
}
