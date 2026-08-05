export type NavItem = {
  label: string;
  href: string;
};

/** The four nav items. `/` is reached through the logo mark, not the nav. */
export const NAV_ITEMS: NavItem[] = [
  { label: "FILM", href: "/film" },
  { label: "PORTFOLIO", href: "/portfolio" },
  { label: "HUMAN", href: "/human" },
  { label: "WTF?", href: "/wtf" },
];

/**
 * Film detail pages live at top-level slugs, not under /film/ — these are live
 * URLs carried over from Squarespace and must not be nested. They still belong
 * to FILM as far as the nav is concerned, so the underline stays put when you
 * drill into a project. Kept here until the routes are driven by Sanity.
 */
export const FILM_PROJECT_SLUGS = [
  "/247",
  "/itrd",
  "/intro",
  "/insane",
  "/eloise",
  "/anticipation",
  "/better",
  "/imsrry",
];

/** Which nav item, if any, owns this pathname. */
export function activeNavHref(pathname: string): string | null {
  if (FILM_PROJECT_SLUGS.includes(pathname)) return "/film";

  const match = NAV_ITEMS.find(
    (item) => pathname === item.href || pathname.startsWith(`${item.href}/`),
  );

  return match ? match.href : null;
}
