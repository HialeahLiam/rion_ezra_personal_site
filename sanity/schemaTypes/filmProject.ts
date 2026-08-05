import { PlayIcon } from "@sanity/icons/Play";
import { defineField, defineType } from "sanity";

/**
 * One film, with its video and its own page of stills.
 *
 * Episodes of a series are film projects too — they just point back at the
 * series they belong to.
 */
export const filmProject = defineType({
  name: "filmProject",
  title: "Film",
  type: "document",
  icon: PlayIcon,
  groups: [
    { name: "main", title: "The film", default: true },
    { name: "video", title: "Video" },
    { name: "series", title: "Series" },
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
        "The bit after rionezra.com/ — for example '247' or 'eloise'. These are already live, so don't change the ones that exist.",
      options: { source: "title", maxLength: 40 },
      validation: (rule) => rule.required(),
    }),

    defineField({
      name: "synopsis",
      title: "Synopsis",
      type: "text",
      rows: 3,
      group: "main",
      description: "A sentence or two, shown under the video.",
    }),

    defineField({
      name: "poster",
      title: "Thumbnail",
      type: "image",
      group: "main",
      description:
        "The frame people see before they press play. The video itself is not loaded until they do — this picture is what stands in for it, so pick a strong frame.",
      options: { hotspot: true },
      validation: (rule) => rule.required(),
    }),

    defineField({
      name: "platform",
      title: "Hosted on",
      type: "string",
      group: "video",
      options: {
        list: [
          { title: "YouTube", value: "youtube" },
          { title: "Vimeo", value: "vimeo" },
        ],
        layout: "radio",
        direction: "horizontal",
      },
      initialValue: "youtube",
      validation: (rule) => rule.required(),
    }),

    defineField({
      name: "videoId",
      title: "Video code",
      type: "string",
      group: "video",
      description:
        "Just the code, not the whole address. In youtu.be/kiHwIIGQpr4 the code is kiHwIIGQpr4. On Vimeo it is the string of numbers, e.g. 983418812.",
      validation: (rule) =>
        rule
          .required()
          .custom((value) =>
            typeof value === "string" && /https?:|\/|\?/.test(value)
              ? "That looks like a full web address. Paste only the code from the end of it."
              : true,
          ),
    }),

    defineField({
      name: "stills",
      title: "Stills gallery",
      type: "reference",
      group: "main",
      to: [{ type: "gallery" }],
      description: "The set of photographs shown underneath the video.",
    }),

    defineField({
      name: "series",
      title: "Part of",
      type: "reference",
      group: "series",
      to: [{ type: "series" }],
      description:
        "Leave empty for a one-off film. If you set this, also add the film to that series' episode list — that list is what sets the running order.",
    }),

    defineField({
      name: "episodeNumber",
      title: "Episode number",
      type: "number",
      group: "series",
      description: "Only for episodes of a series.",
      validation: (rule) => rule.integer().positive(),
    }),
  ],

  orderings: [
    {
      title: "Episode order",
      name: "episodeAsc",
      by: [{ field: "episodeNumber", direction: "asc" }],
    },
    {
      title: "Title A–Z",
      name: "titleAsc",
      by: [{ field: "title", direction: "asc" }],
    },
  ],

  preview: {
    select: {
      title: "title",
      slug: "slug.current",
      poster: "poster",
      episode: "episodeNumber",
      seriesTitle: "series.title",
    },
    prepare({ title, slug, poster, episode, seriesTitle }) {
      const part = seriesTitle
        ? `${seriesTitle}${episode ? `, ep. ${episode}` : ""}`
        : "Standalone";
      return {
        title: title || "Untitled film",
        subtitle: `/${slug ?? "…"} · ${part}`,
        media: poster,
      };
    },
  },
});
