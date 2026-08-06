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
      <div className="flex h-header items-center justify-between px-5 md:px-[60px]">
        {/* Logo + nav cluster together on the left, as on the original site —
            the nav is not a right-aligned counterweight to the mark.
            Measured at 1504px: logo 45×36 at x60, nav from x125, 22px gaps. */}
        <div className="flex items-center">
          <Link
            href="/"
            aria-label="Rion Ezra — home"
            className="block h-[36px] w-[45px] shrink-0 transition-opacity duration-[140ms] ease-in-out hover:opacity-60"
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

        {/* Mobile toggle — under 768px */}
        <button
          type="button"
          onClick={() => setMenuOpen((open) => !open)}
          aria-expanded={menuOpen}
          aria-controls="mobile-nav"
          className="font-accent text-[14px] tracking-ui text-black uppercase md:hidden"
        >
          {menuOpen ? "CLOSE" : "MENU"}
        </button>
      </div>

      {/* Mobile panel */}
      <nav
        id="mobile-nav"
        aria-label="Primary"
        hidden={!menuOpen}
        className="fixed inset-x-0 top-header bottom-0 bg-bg px-5 md:hidden"
      >
        <ul className="flex flex-col gap-6 pt-6">
          {NAV_ITEMS.map((item) => (
            <li key={item.href}>
              <Link
                href={item.href}
                aria-current={isActive(item.href) ? "page" : undefined}
                onClick={() => setMenuOpen(false)}
                className={[
                  "inline-block font-ui text-[18px] leading-none tracking-ui uppercase",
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
