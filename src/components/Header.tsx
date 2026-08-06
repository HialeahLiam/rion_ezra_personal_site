"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { activeNavHref, NAV_ITEMS } from "@/lib/nav";

type HeaderProps = {
  /** The mark: the Website+GRAIN phone photograph, from siteSettings (or the
      home gallery as a fallback). Null keeps the plain square. */
  logoUrl?: string | null;
};

export default function Header({ logoUrl = null }: HeaderProps) {
  const pathname = usePathname();
  const [menuOpen, setMenuOpen] = useState(false);

  const activeHref = activeNavHref(pathname);
  const isActive = (href: string) => href === activeHref;

  return (
    <header className="fixed inset-x-0 top-0 z-50 h-header border-b border-black bg-bg">
      <div className="flex h-header items-center justify-between px-[23px] md:px-[60px]">
        {/* Logo + nav cluster together on the left, as on the original site —
            the nav is not a right-aligned counterweight to the mark.
            Measured at 1504px: logo 45×36 at x60, nav from x125, 22px gaps. */}
        <div className="flex items-center">
          <Link
            href="/"
            aria-label="Rion Ezra — home"
            className="block h-[23px] w-[29px] shrink-0 transition-opacity duration-[140ms] ease-in-out hover:opacity-60 md:h-[36px] md:w-[45px]"
          >
            {logoUrl ? (
              <Image
                src={logoUrl}
                alt=""
                width={45}
                height={36}
                priority
                className="h-full w-full object-cover"
              />
            ) : (
              <span className="block h-full w-full bg-black" />
            )}
          </Link>

          {/* Desktop nav — 768px and up */}
          <nav className="ml-[20px] hidden md:block" aria-label="Primary">
            <ul className="flex items-center gap-[22px]">
              {NAV_ITEMS.map((item) => (
                <li key={item.href}>
                  <Link
                    href={item.href}
                    aria-current={isActive(item.href) ? "page" : undefined}
                    className={[
                      "font-ui text-[14.2px] leading-none tracking-ui text-ink uppercase",
                      "border-b pb-[3px] transition-colors duration-[140ms] ease-in-out",
                      isActive(item.href)
                        ? "border-black text-black"
                        : "border-transparent hover:text-black",
                    ].join(" ")}
                  >
                    {item.label}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>
        </div>

        {/* Mobile toggle — under 768px. A burger, as on the live site. */}
        <button
          type="button"
          onClick={() => setMenuOpen((open) => !open)}
          aria-expanded={menuOpen}
          aria-controls="mobile-nav"
          aria-label={menuOpen ? "Close menu" : "Open menu"}
          className="flex h-[44px] w-[44px] flex-col items-center justify-center gap-[9px] md:hidden"
        >
          <span
            className={`block h-[2px] w-[36px] bg-ink transition-transform duration-[140ms] ease-in-out ${menuOpen ? "translate-y-[5.5px] rotate-45" : ""}`}
          />
          <span
            className={`block h-[2px] w-[36px] bg-ink transition-transform duration-[140ms] ease-in-out ${menuOpen ? "-translate-y-[5.5px] -rotate-45" : ""}`}
          />
        </button>
      </div>

      {/* Mobile panel */}
      <nav
        id="mobile-nav"
        aria-label="Primary"
        hidden={!menuOpen}
        className="fixed inset-x-0 top-header bottom-0 bg-bg px-5 md:hidden"
      >
        {/* Centered stack, 31.9px items — measured off the live menu. */}
        <ul className="flex flex-col items-center gap-[22px] pt-[77vw] text-center">
          {NAV_ITEMS.map((item) => (
            <li key={item.href}>
              <Link
                href={item.href}
                aria-current={isActive(item.href) ? "page" : undefined}
                onClick={() => setMenuOpen(false)}
                className={[
                  "inline-block font-ui text-[31.9px] leading-none tracking-ui uppercase",
                  "border-b pb-[4px]",
                  isActive(item.href)
                    ? "border-black text-black"
                    : "border-transparent text-ink",
                ].join(" ")}
              >
                {item.label}
              </Link>
            </li>
          ))}
        </ul>
      </nav>
    </header>
  );
}
