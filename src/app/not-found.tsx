import Link from "next/link";
import Marquee from "@/components/Marquee";
import Section from "@/components/Section";
import { NAV_ITEMS } from "@/lib/nav";

/**
 * The 404 page, which on this site is the least surprising page there is:
 * `ERROR 404:` already runs across the homepage and the about page as a brand
 * motif. Reaching an actual missing page just means the marquee is finally
 * telling the truth.
 */
export default function NotFound() {
  return (
    <>
      <Section band="bg" padded={false} className="pt-16 pb-4">
        <Marquee text="ERROR 404:" />
      </Section>

      <Section band="bg" className="pb-24">
        <h1 className="sr-only">Page not found</h1>

        <p className="max-w-[46ch] font-accent text-[18.2px] tracking-ui text-ink md:text-[25px]">
          That page does not exist. It may never have.
        </p>

        <nav aria-label="Site" className="mt-10">
          <ul className="flex flex-wrap gap-x-6 gap-y-3">
            {NAV_ITEMS.map((item) => (
              <li key={item.href}>
                <Link
                  href={item.href}
                  className="border-b border-transparent pb-[3px] font-ui text-[14px] tracking-ui text-ink uppercase transition-colors duration-[140ms] ease-in-out hover:border-black hover:text-black"
                >
                  {item.label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>
      </Section>
    </>
  );
}
