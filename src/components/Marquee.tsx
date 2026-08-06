import type { CSSProperties } from "react";

type MarqueeProps = {
  /** The text to repeat. `ERROR 404:` is the site's brand motif. */
  text: string;
  /** Seconds for one full loop. 18s is the measured site default. */
  duration?: number;
  /** `left` scrolls text right-to-left (the site default). */
  direction?: "left" | "right";
  /** Copies of `text` per half-track. Two halves are rendered. */
  repeat?: number;
  /** Space between copies. Use an em length so it tracks the type size. */
  gap?: string;
  /** Typography for the track. Defaults to the display treatment. */
  className?: string;
  /** Inline overrides for the track — e.g. an exact vw font size. */
  style?: CSSProperties;
};

/**
 * Pure-CSS marquee: one track holding two identical halves, translated
 * `0 → -50%`. Because the halves are identical, -50% lands exactly where the
 * loop started, so it reads as continuous. No JS, no scroll listener — the
 * motion budget for this site is small and this is most of it.
 *
 * The duplicated copies are `aria-hidden`; the text is exposed once to
 * assistive tech through the visually-hidden span.
 */
export default function Marquee({
  text,
  duration = 18,
  direction = "left",
  repeat = 4,
  gap = "0.4em",
  className = "type-display text-display-lg",
  style,
}: MarqueeProps) {
  const copies = Array.from({ length: repeat }, (_, i) => i);

  const half = (key: string) => (
    <div key={key} className="rz-marquee__half" style={{ gap }}>
      {copies.map((i) => (
        <span key={i}>{text}</span>
      ))}
    </div>
  );

  return (
    <div className="w-full overflow-hidden">
      <style href="rz-marquee" precedence="default">
        {MARQUEE_CSS}
      </style>

      <span className="sr-only">{text}</span>

      <div
        aria-hidden="true"
        className={`rz-marquee__track ${className}`}
        style={
          {
            animationDuration: `${duration}s`,
            animationDirection: direction === "right" ? "reverse" : "normal",
            gap,
            ...style,
          } as CSSProperties
        }
      >
        {half("a")}
        {half("b")}
      </div>
    </div>
  );
}

const MARQUEE_CSS = `
@keyframes rz-marquee {
  from { transform: translateX(0); }
  to   { transform: translateX(-50%); }
}
.rz-marquee__track {
  display: flex;
  width: max-content;
  flex-wrap: nowrap;
  white-space: nowrap;
  will-change: transform;
  animation-name: rz-marquee;
  animation-timing-function: linear;
  animation-iteration-count: infinite;
}
.rz-marquee__half {
  display: flex;
  flex-wrap: nowrap;
}
@media (prefers-reduced-motion: reduce) {
  .rz-marquee__track {
    animation: none;
    transform: none;
  }
}
`;
