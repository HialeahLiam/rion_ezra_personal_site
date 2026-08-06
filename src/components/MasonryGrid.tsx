import type { ReactNode } from "react";
import MediaItem, { type MediaItemProps } from "./MediaItem";

/** Keyed on `page + filename`, never filename alone — ten filenames repeat. */
export type MasonryItem = MediaItemProps & { id: string };

type MasonryGridProps = {
  items: MasonryItem[];
  /** Columns at 768px and up. */
  columns?: number;
  /** Columns under 768px. */
  mobileColumns?: number;
  /** Gutter in px, both axes. */
  gap?: number;
  /** Override the cell contents — wrap in a link, add a caption, etc. */
  renderItem?: (item: MasonryItem, index: number) => ReactNode;
  className?: string;
};

/**
 * Greedy shortest-column packing over *known* aspect ratios, returning source
 * indices per column.
 *
 * Heights are in units of one column width (a 0.8-ratio portrait is 1.25 tall),
 * which is all the comparison needs — the columns are equal width. Gutters are
 * left out: they are a fixed px value we cannot convert to those units without
 * knowing the rendered column width, and at ~12px against a ~470px column the
 * bias is under 3% per item.
 *
 * Ties go to the leftmost column, so the first N items land left-to-right and
 * the top of the grid reads in Rion's curated order. This is the whole reason
 * CSS `columns` is off the table: it fills column 1 top-to-bottom first.
 */
export function distributeByRunningHeight(
  aspectRatios: number[],
  columnCount: number,
): number[][] {
  const count = Math.max(1, Math.floor(columnCount));
  const columns: number[][] = Array.from({ length: count }, () => []);
  const heights = new Array<number>(count).fill(0);

  aspectRatios.forEach((ratio, index) => {
    let target = 0;
    for (let i = 1; i < count; i += 1) {
      if (heights[i] < heights[target]) target = i;
    }
    columns[target].push(index);
    heights[target] += 1 / (ratio > 0 ? ratio : 1);
  });

  return columns;
}

/**
 * Full-bleed masonry. Both the desktop and the mobile packing are computed on
 * the server — the ratios are known up front, so nothing has to be measured in
 * the browser and there is no client JS here at all. A media query picks which
 * tree is displayed; the other is `display: none`, so it is out of the
 * accessibility tree and its lazy images never enter the viewport to load.
 *
 * Nothing here is tuned for portrait or landscape. `/portfolio` is 84/13
 * portrait and the film pages are ~95% landscape; both fall out of the packing
 * on their own. Adjust `columns` per gallery if a page wants fewer, wider cells.
 */
export default function MasonryGrid({
  items,
  columns = 3,
  mobileColumns = 2,
  gap = 11,
  renderItem,
  className = "",
}: MasonryGridProps) {
  const ratios = items.map((item) => item.aspectRatio);
  const desktop = distributeByRunningHeight(ratios, columns);
  const mobile = distributeByRunningHeight(ratios, mobileColumns);

  const cell = (index: number) => {
    const item = items[index];
    return (
      <div key={item.id} style={{ aspectRatio: item.aspectRatio > 0 ? item.aspectRatio : 1 }}>
        {renderItem ? renderItem(item, index) : <MediaItem {...item} />}
      </div>
    );
  };

  // The live grids run 11px gutters on desktop and 2px on mobile; a wrapper
  // can override per breakpoint via --masonry-gap, else the prop applies.
  const gapValue = `var(--masonry-gap, ${gap}px)`;

  const tree = (distribution: number[][], visibility: string) => (
    <div className={`${visibility} w-full`} style={{ gap: gapValue }}>
      {distribution.map((column, i) => (
        <div key={i} className="flex min-w-0 flex-1 flex-col" style={{ gap: gapValue }}>
          {column.map(cell)}
        </div>
      ))}
    </div>
  );

  return (
    <div className={className}>
      {tree(mobile, "flex md:hidden")}
      {tree(desktop, "hidden md:flex")}
    </div>
  );
}
