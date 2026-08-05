import type { ReactNode } from "react";

export type Band = "bg" | "surface";

const BAND_CLASS: Record<Band, string> = {
  bg: "bg-bg",
  surface: "bg-surface",
};

/**
 * Sections alternate `--bg` and `--surface`. Pass the band explicitly, or use
 * `bandFor(index)` when mapping over a list so the stripes stay in sequence.
 */
export function bandFor(index: number): Band {
  return index % 2 === 0 ? "bg" : "surface";
}

type SectionProps = {
  children: ReactNode;
  band?: Band;
  /** Galleries are full-bleed — set false to drop the horizontal padding. */
  padded?: boolean;
  className?: string;
  id?: string;
};

export default function Section({
  children,
  band = "bg",
  padded = true,
  className = "",
  id,
}: SectionProps) {
  return (
    <section
      id={id}
      className={[
        BAND_CLASS[band],
        "w-full",
        padded ? "px-5 md:px-8" : "",
        className,
      ]
        .filter(Boolean)
        .join(" ")}
    >
      {children}
    </section>
  );
}
