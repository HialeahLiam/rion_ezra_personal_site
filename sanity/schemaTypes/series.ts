import { StackCompactIcon } from "@sanity/icons/StackCompact";
import { defineArrayMember, defineField, defineType } from "sanity";

/**
 * A series of films, e.g. Into The Rabbit Den.
 *
 * A series gets its own page, with its own trailer and stills, plus the list of
 * episodes in running order.
 */
export const series = defineType({
  name: "series",
  title: "Series",
  type: "document",
  icon: StackCompactIcon,
  groups: [
    { name: "main", title: "The series", default: true },
    { name: "video", title: "Video" },
  ],
  fields: [
    defineField({
      name: "title",
      title: "Title",
      type: "string",
      group: "main",
      validation: (rule) => rule.required(),
    }),

    defineField({
      name: "slug",
      title: "Web address",
      type: "slug",
      group: "main",
      description:
        "The bit after rionezra.com/ — 'itrd' for Into The Rabbit Den. Already live, so leave it as it is.",
      options: { source: "title", maxLength: 40 },
      validation: (rule) => rule.required(),
    }),

    defineField({
      name: "logline",
      title: "Logline",
      type: "text",
      rows: 2,
      group: "main",
      description: "The one-sentence pitch, shown on the series page.",
    }),

    defineField({
      name: "episodes",
      title: "Episodes",
      type: "array",
      group: "main",
      description:
        "In running order — drag to reorder. This list is what sets the order on the site.",
      of: [
        defineArrayMember({
          type: "reference",
          to: [{ type: "filmProject" }],
        }),
      ],
      validation: (rule) =>
        rule.unique().warning("The same episode is listed twice."),
    }),

    defineField({
      name: "poster",
      title: "Thumbnail",
      type: "image",
      group: "main",
      description:
        "The frame people see before they press play on the series video.",
      options: { hotspot: true },
    }),

    defineField({
      name: "stills",
      title: "Stills gallery",
      type: "reference",
      group: "main",
      to: [{ type: "gallery" }],
      description: "The set of photographs shown on the series page.",
    }),

    defineField({
      name: "platform",
      title: "Hosted on",
      type: "string",
      group: "video",
      description: "Into The Rabbit Den is the one video on the site that lives on Vimeo.",
      options: {
        list: [
          { title: "YouTube", value: "youtube" },
          { title: "Vimeo", value: "vimeo" },
        ],
        layout: "radio",
        direction: "horizontal",
      },
      initialValue: "youtube",
    }),

    defineField({
      name: "videoId",
      title: "Video code",
      type: "string",
      group: "video",
      description:
        "Just the code, not the whole address. In vimeo.com/983418812 the code is 983418812. Leave empty if the series page has no video of its own.",
      validation: (rule) =>
        rule.custom((value) =>
          typeof value === "string" && /https?:|\/|\?/.test(value)
            ? "That looks like a full web address. Paste only the code from the end of it."
            : true,
        ),
    }),
  ],

  preview: {
    select: {
      title: "title",
      slug: "slug.current",
      poster: "poster",
      episodes: "episodes",
    },
    prepare({ title, slug, poster, episodes }) {
      const count = Array.isArray(episodes) ? episodes.length : 0;
      return {
        title: title || "Untitled series",
        subtitle: `/${slug ?? "…"} · ${count} ${count === 1 ? "episode" : "episodes"}`,
        media: poster,
      };
    },
  },
});
