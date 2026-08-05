"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";

type RevealOnScrollProps = {
  children: ReactNode;
  /** ms to hold before revealing — for staggering siblings. */
  delay?: number;
  /** Fires this far before the element reaches the viewport edge. */
  rootMargin?: string;
  threshold?: number;
  className?: string;
};

/**
 * Fade and rise on viewport enter, once. IntersectionObserver, no scroll
 * listener.
 *
 * Reduced motion is handled in CSS, not JS: the `motion-reduce:` classes hold
 * the content visible from first paint — before hydration, not just after —
 * and the site-wide reduced-motion rule in globals.css collapses the
 * transition. If the observer is missing entirely the content is shown rather
 * than left hidden.
 */
export default function RevealOnScroll({
  children,
  delay = 0,
  rootMargin = "0px 0px -10% 0px",
  threshold = 0,
  className = "",
}: RevealOnScrollProps) {
  const ref = useRef<HTMLDivElement>(null);
  const [revealed, setRevealed] = useState(false);

  useEffect(() => {
    const node = ref.current;
    if (!node) return;

    if (typeof IntersectionObserver === "undefined") {
      // Nothing to observe with — show the content rather than stranding it
      // at opacity 0.
      const frame = requestAnimationFrame(() => setRevealed(true));
      return () => cancelAnimationFrame(frame);
    }

    const observer = new IntersectionObserver(
      (entries) => {
        if (!entries.some((entry) => entry.isIntersecting)) return;
        setRevealed(true);
        observer.disconnect();
      },
      { rootMargin, threshold },
    );

    observer.observe(node);
    return () => observer.disconnect();
  }, [rootMargin, threshold]);

  return (
    <div
      ref={ref}
      style={delay ? { transitionDelay: `${delay}ms` } : undefined}
      className={[
        "transition-[opacity,transform] duration-[400ms] ease-[cubic-bezier(0.4,0,0.2,1)]",
        "motion-reduce:translate-y-0 motion-reduce:opacity-100",
        revealed ? "translate-y-0 opacity-100" : "translate-y-3 opacity-0",
        className,
      ]
        .filter(Boolean)
        .join(" ")}
    >
      {children}
    </div>
  );
}
