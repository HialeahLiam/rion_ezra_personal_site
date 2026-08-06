import type { Metadata } from "next";
import { PortableText, type PortableTextComponents } from "@portabletext/react";
import Marquee from "@/components/Marquee";
import MediaItem from "@/components/MediaItem";
import Section from "@/components/Section";
import { toMediaProps } from "@/lib/media";
import { getAbout, getGalleryBySlug } from "@/lib/sanity";

export const metadata: Metadata = {
  title: "WTF?",
  description:
    "Rion Ezra is a freelance Director, Producer, and Photographer living in Los Angeles, CA.",
  alternates: { canonical: "/wtf" },
};

/** Body copy only — the bio field allows paragraphs, bold, italic and links. */
const components: PortableTextComponents = {
  block: {
    normal: ({ children }) => (
      <p className="mb-6 max-w-[46ch] text-[17.8px] leading-[1.5] tracking-ui text-ink last:mb-0 md:text-[30px]">
        {children}
      </p>
    ),
  },
  marks: {
    link: ({ children, value }) => (
      <a
        href={typeof value?.href === "string" ? value.href : "#"}
        className="border-b border-ink/40 transition-colors duration-[140ms] ease-in-out hover:border-black hover:text-black"
      >
        {children}
      </a>
    ),
  },
};

export default async function WtfPage() {
  const [about, gallery] = await Promise.all([
    getAbout(),
    getGalleryBySlug("wtf"),
  ]);

  const email = about?.email ?? "rion@rionezra.com";
  const instagram = about?.instagramHandle ?? "rionofphoenix";

  // The page's own photograph. `about.portrait` wins if Rion sets one in the
  // Studio; until then it is the single frame the import put in the `wtf`
  // gallery, which is what the live page shows.
  const portrait = gallery?.media?.[0]
    ? toMediaProps(gallery.media[0], {
        sizes: "(max-width: 768px) 100vw, 40vw",
        priority: true,
      })
    : null;

  return (
    <>
      <Section band="bg" className="pt-12 pb-16 md:pt-20 md:pb-24">
        <p className="font-accent text-[10px] tracking-ui text-ink uppercase md:text-[18.2px]">
          About
        </p>

        <h1 className="type-display mt-4 text-display-lg">
          {about?.title ?? "Rion Ezra"}
        </h1>

        <div className="mt-10 grid gap-12 md:grid-cols-[minmax(0,1fr)_minmax(0,0.8fr)] md:gap-16">
          <div>
            {about?.bio?.length ? (
              <PortableText value={about.bio} components={components} />
            ) : (
              <p className="max-w-[46ch] text-[17.8px] leading-[1.5] tracking-ui text-ink md:text-[30px]">
                Rion Ezra is a freelance Director, Producer, and Photographer
                living in Los Angeles, CA.
              </p>
            )}

            {/* Contact is a mailto and an Instagram link. There is no form on
                the live site and Rion did not ask for one. */}
            <p className="mt-8 max-w-[46ch] text-[17.8px] leading-[1.5] tracking-ui text-ink md:text-[30px]">
              Feel free to contact me through{" "}
              <a
                href={`mailto:${email}`}
                className="border-b border-ink/40 transition-colors duration-[140ms] ease-in-out hover:border-black hover:text-black"
              >
                {email}
              </a>{" "}
              or Instagram{" "}
              <a
                href={`https://instagram.com/${instagram}`}
                rel="me noopener"
                className="border-b border-ink/40 transition-colors duration-[140ms] ease-in-out hover:border-black hover:text-black"
              >
                @{instagram}
              </a>
            </p>
          </div>

          {portrait ? (
            <div className="w-full">
              <MediaItem {...portrait} />
            </div>
          ) : null}
        </div>
      </Section>

      {/* `ERROR 404:` closes this page as it opens the homepage — brand motif,
          not an error state. */}
      <Section band="surface" padded={false} className="py-8">
        <Marquee text="ERROR 404:" />
      </Section>
    </>
  );
}
