import type { Metadata } from "next";
import type { ReactNode } from "react";
import { PortableText, type PortableTextComponents } from "@portabletext/react";
import Marquee from "@/components/Marquee";
import MediaItem from "@/components/MediaItem";
import { toMediaProps } from "@/lib/media";
import { getAbout, getGalleryBySlug } from "@/lib/sanity";

export const metadata: Metadata = {
  title: "WTF?",
  description:
    "Rion Ezra is a freelance Director, Producer, and Photographer living in Los Angeles, CA.",
  alternates: { canonical: "/wtf" },
};

/**
 * `/wtf` is one screen, measured off the live site at 1504px (divide by 15.04
 * for the vw values):
 *
 *   heading   34px display type at x97/y214, underlined, the name struck out
 *   body      Courier 15.3px at x118/y298, ~450px wide, no paragraph gaps
 *   photo     764px wide at x603/y256, above the marquee
 *   marquee   ERROR 404: at 142px, y610, edge-faded, behind the photo
 *
 * The strikethroughs are part of the page's glitch styling on the live site —
 * the name in the heading and the words below are struck out on purpose.
 */

/** Wraps every occurrence of `target` in a line-through. */
function strike(text: string, target: string): ReactNode[] {
  const parts = text.split(target);
  return parts.flatMap((part, i) =>
    i === 0 ? [part] : [<s key={i}>{target}</s>, part],
  );
}

const components: PortableTextComponents = {
  block: {
    normal: ({ children }) => <p>{children}</p>,
  },
  marks: {
    link: ({ children, value }) => (
      <a
        href={typeof value?.href === "string" ? value.href : "#"}
        className="transition-opacity duration-[140ms] ease-in-out hover:opacity-60"
      >
        {children}
      </a>
    ),
  },
  types: {},
};

export default async function WtfPage() {
  const [about, gallery] = await Promise.all([
    getAbout(),
    getGalleryBySlug("wtf"),
  ]);

  const title = about?.title ?? "RION EZRA";
  const email = about?.email ?? "rion@rionezra.com";
  const instagram = about?.instagramHandle ?? "rionofphoenix";

  // Strike the name wherever the bio mentions it, as the live page does.
  const bioComponents: PortableTextComponents = {
    ...components,
    block: {
      normal: ({ children }) => (
        <p>
          {Array.isArray(children)
            ? children.map((child, i) =>
                typeof child === "string" ? (
                  <span key={i}>{strike(child, "Rion Ezra")}</span>
                ) : (
                  child
                ),
              )
            : children}
        </p>
      ),
    },
  };

  // The page's own photograph. `about.portrait` wins if Rion sets one in the
  // Studio; until then it is the single frame the import put in the `wtf`
  // gallery, which is what the live page shows.
  const portrait = gallery?.media?.[0]
    ? toMediaProps(gallery.media[0], {
        sizes: "(max-width: 768px) 100vw, 51vw",
        priority: true,
      })
    : null;

  return (
    <div className="relative min-h-[194.6vw] overflow-hidden md:min-h-[56.32vw]">
      {/* The marquee, behind the photo, fading out toward both edges. */}
      <div
        aria-hidden="true"
        className="absolute inset-x-0 top-[133.6vw] z-0 [--mqw-fs:22.45vw] md:top-[34.38vw] md:[--mqw-fs:9.46vw]"
        style={{
          maskImage:
            "linear-gradient(to right, rgba(0,0,0,0.25), #000 28%, #000 72%, rgba(0,0,0,0.2))",
          WebkitMaskImage:
            "linear-gradient(to right, rgba(0,0,0,0.25), #000 28%, #000 72%, rgba(0,0,0,0.2))",
        }}
      >
        <Marquee
          text="ERROR 404:"
          className="type-display"
          style={{ fontSize: "var(--mqw-fs)", lineHeight: 1.4 }}
        />
      </div>

      <div className="relative z-10 pt-[27.7vw] text-center md:absolute md:top-[8.18vw] md:left-[6.45vw] md:p-0 md:text-left">
        <h1
          className="type-display inline-block underline text-[6.87vw] md:text-[max(20px,2.264vw)]"
          style={{ lineHeight: 1.25 }}
        >
          About <s>{title}</s>
        </h1>
      </div>

      <div
        className="relative z-10 mt-[10.1vw] px-[6.13vw] font-accent text-[4.16vw] leading-[1.35] text-ink md:absolute md:top-[13.63vw] md:left-[7.85vw] md:mt-0 md:w-[29.9vw] md:p-0 md:text-[1.016vw]"
      >
        {about?.bio?.length ? (
          <PortableText value={about.bio} components={bioComponents} />
        ) : (
          <p>
            <s>Rion Ezra</s> is a freelance Director, Producer, and Photographer
            living in Los Angeles, CA.
          </p>
        )}

        {/* Contact is a mailto and an Instagram link. There is no form on the
            live site and Rion did not ask for one. */}
        <p>
          <s>Feel</s> free to contact me through{" "}
          <a
            href={`mailto:${email}`}
            className="transition-opacity duration-[140ms] ease-in-out hover:opacity-60"
          >
            {email}
          </a>{" "}
          or Instagram{" "}
          <a
            href={`https://instagram.com/${instagram}`}
            rel="me noopener"
            className="transition-opacity duration-[140ms] ease-in-out hover:opacity-60"
          >
            @{instagram}
          </a>
        </p>
      </div>

      {portrait ? (
        <div className="relative z-10 mt-[18.4vw] ml-[28.8vw] w-[65.3vw] md:absolute md:top-[10.84vw] md:left-[40.09vw] md:mt-0 md:ml-0 md:w-[50.8vw]">
          <MediaItem {...portrait} />
        </div>
      ) : null}
    </div>
  );
}
