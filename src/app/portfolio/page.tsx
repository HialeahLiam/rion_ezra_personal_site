import type { Metadata } from "next";
import { notFound } from "next/navigation";
import MasonryGrid from "@/components/MasonryGrid";
import Section from "@/components/Section";
import { STILLS_SIZES, toMasonryItems } from "@/lib/media";
import { getGalleryBySlug } from "@/lib/sanity";

export const metadata: Metadata = {
  title: "Portfolio",
  description:
    "Stills by Rion Ezra — portrait, editorial and commercial photography from Los Angeles.",
  alternates: { canonical: "/portfolio" },
};

export default async function PortfolioPage() {
  const gallery = await getGalleryBySlug("portfolio");
  if (!gallery) notFound();

  // 99 photographs, 87 of them portrait, on a page that runs to about 21,000px.
  // Only the first row is eager; everything else stays lazy, and every cell
  // reserves its height from the ratio before it loads.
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
      {/* The live page carries no visible title — the grid is the page. The
          heading is here for screen readers and the document outline only. */}
      <h1 className="sr-only">Portfolio</h1>
      <MasonryGrid items={items} />
    </Section>
  );
}
