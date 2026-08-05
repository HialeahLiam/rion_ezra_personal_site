import { ImagesIcon } from "@sanity/icons/Images";
import { defineArrayMember, defineField, defineType } from "sanity";

/**
 * An ordered set of pictures — one per page that shows a grid.
 *
 * Order matters: the grid keeps the sequence you set here, reading
 * left-to-right across the columns.
 */
export const gallery = defineType({
  name: "gallery",
  title: "Gallery",
  type: "document",
  icon: ImagesIcon,
  fields: [
    defineField({
      name: "title",
      title: "Name",
      type: "string",
      description: "For your own reference in here. Not shown on the website.",
      validation: (rule) => rule.required(),
    }),

    defineField({
      name: "slug",
      title: "Web address",
      type: "slug",
      description:
        "The bit after rionezra.com/ — for example 'portfolio'. These are already live and people have linked to them, so leave existing ones alone.",
      options: { source: "title", maxLength: 40 },
      validation: (rule) => rule.required(),
    }),

    defineField({
      name: "cover",
      title: "Cover picture",
      type: "image",
      description:
        "Optional. Used as the thumbnail for this gallery in here, and when the page is shared as a link.",
      options: { hotspot: true },
    }),

    defineField({
      name: "media",
      title: "Pictures",
      type: "array",
      description:
        "Drag to reorder. The grid reads left to right, so the order here is the order on the page.",
      of: [
        defineArrayMember({
          type: "reference",
          to: [{ type: "mediaItem" }],
        }),
      ],
      options: { layout: "grid" },
      validation: (rule) =>
        rule.unique().warning("The same picture appears twice in this gallery."),
    }),
  ],

  preview: {
    select: { title: "title", slug: "slug.current", cover: "cover", media: "media" },
    prepare({ title, slug, cover, media }) {
      const count = Array.isArray(media) ? media.length : 0;
      return {
        title: title || "Untitled gallery",
        subtitle: `/${slug ?? "…"} · ${count} ${count === 1 ? "picture" : "pictures"}`,
        media: cover,
      };
    },
  },
});
