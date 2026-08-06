import type { Metadata } from "next";
import { notFound } from "next/navigation";
import MasonryGrid from "@/components/MasonryGrid";
import Section from "@/components/Section";
import { STILLS_SIZES, toMasonryItems } from "@/lib/media";
import { getGalleryBySlug } from "@/lib/sanity";

export const metadata: Metadata = {
  title: "Human",
  description:
    "Human — portraiture and people, photographed by Rion Ezra in Los Angeles.",
  alternates: { canonical: "/human" },
};

export default async function HumanPage() {
  const gallery = await getGalleryBySlug("human");
  if (!gallery) notFound();

  // Same shape as /portfolio: 32 frames, 27 of them portrait.
  const items = toMasonryItems(gallery.media, {
    sizes: STILLS_SIZES,
    priorityCount: 3,
  });

  return (
    // Frame and gutters measured off the live grid: 11px desktop, 2-3px mobile.
    <Section
      band="bg"
      padded={false}
      className="px-[3px] pb-[3px] [--masonry-gap:2px] md:px-[11px] md:pb-[11px] md:[--masonry-gap:11px]"
    >
      <h1 className="sr-only">Human</h1>
      <MasonryGrid items={items} />
    </Section>
  );
}
