import { OG_CONTENT_TYPE, OG_SIZE, ogCard } from "@/lib/og";
import { getFilmProjectBySlug, getFilmSlugs, getSeriesBySlug } from "@/lib/sanity";

export const alt = "Rion Ezra";
export const size = OG_SIZE;
export const contentType = OG_CONTENT_TYPE;

/** One card per film page, built at the same time as the pages themselves. */
export async function generateStaticParams() {
  const slugs = await getFilmSlugs();
  return slugs.map((project) => ({ project }));
}

export default async function Image({
  params,
}: {
  // A Promise here as well as on the page — image routes take the same shape.
  params: Promise<{ project: string }>;
}) {
  const { project } = await params;
  const [film, series] = await Promise.all([
    getFilmProjectBySlug(project),
    getSeriesBySlug(project),
  ]);

  const title = series?.title ?? film?.title ?? "Rion Ezra";
  const subtitle = series
    ? "SERIES · DIRECTED BY RION EZRA"
    : film?.series
      ? `${film.series.title.toUpperCase()} · DIRECTED BY RION EZRA`
      : "DIRECTED BY RION EZRA";

  return ogCard({ title, subtitle });
}
