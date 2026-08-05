import { CogIcon } from "@sanity/icons/Cog";
import { defineField, defineType } from "sanity";

/**
 * Site-wide settings. One of a kind — there is only ever one of these.
 */
export const siteSettings = defineType({
  name: "siteSettings",
  title: "Site settings",
  type: "document",
  icon: CogIcon,
  fields: [
    defineField({
      name: "title",
      title: "Site title",
      type: "string",
      description:
        "Shown in the browser tab and used by Google as the headline for the site.",
      validation: (rule) => rule.required(),
    }),

    defineField({
      name: "description",
      title: "Site description",
      type: "text",
      rows: 2,
      description:
        "The couple of lines Google shows underneath the title in search results. Aim for 150 characters or so.",
      validation: (rule) =>
        rule
          .required()
          .max(160)
          .warning("Anything past 160 characters gets cut off in search results."),
    }),

    defineField({
      name: "logo",
      title: "Logo",
      type: "image",
      description: "The small square mark in the top-left of every page.",
    }),

    defineField({
      name: "grainOverlay",
      title: "Grain texture",
      type: "image",
      description:
        "The film-grain layer laid over the whole site. Leave it alone unless you want a different grain.",
    }),
  ],

  preview: {
    select: { title: "title", media: "logo" },
    prepare({ title, media }) {
      return { title: "Site settings", subtitle: title, media };
    },
  },
});
