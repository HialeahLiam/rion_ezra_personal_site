import { ImageIcon } from "@sanity/icons/Image";
import { defineField, defineType } from "sanity";

import { hiddenUnlessKindIs, requiredWhenKindIs } from "./helpers";

/**
 * A single picture — or a short looping clip, for the frames that used to be
 * animated GIFs. One of these per file; galleries point at them, so the same
 * picture can appear on more than one page without being uploaded twice.
 */
export const mediaItem = defineType({
  name: "mediaItem",
  title: "Media",
  type: "document",
  icon: ImageIcon,
  fieldsets: [
    {
      name: "source",
      title: "Where this came from",
      options: { collapsible: true, collapsed: true },
      description:
        "Filled in automatically when the old site was imported. You can ignore this.",
    },
  ],
  fields: [
    defineField({
      name: "kind",
      title: "Is this a picture or a clip?",
      type: "string",
      description:
        "Clips are the short looping animations — no sound, no play button, they just run.",
      options: {
        list: [
          { title: "Picture", value: "image" },
          { title: "Looping clip", value: "video" },
        ],
        layout: "radio",
        direction: "horizontal",
      },
      initialValue: "image",
      validation: (rule) => rule.required(),
    }),

    defineField({
      name: "image",
      title: "Picture",
      type: "image",
      description: "Upload the largest version you have. It gets resized for you.",
      options: { hotspot: true },
      hidden: hiddenUnlessKindIs("image"),
      validation: (rule) =>
        rule.custom(requiredWhenKindIs("image", "Add a picture, or switch this to a looping clip.")),
    }),

    defineField({
      name: "video",
      title: "Clip",
      type: "object",
      description:
        "Two files of the same clip. Browsers pick whichever one they can play — MP4 is the one that always works.",
      hidden: hiddenUnlessKindIs("video"),
      options: { columns: 2 },
      fields: [
        defineField({
          name: "mp4",
          title: "MP4",
          type: "file",
          options: { accept: "video/mp4" },
          validation: (rule) =>
            rule.custom(requiredWhenKindIs("video", "An MP4 is required — it is the fallback every browser can play.")),
        }),
        defineField({
          name: "webm",
          title: "WebM",
          type: "file",
          description: "Optional. Smaller than the MP4 where it is supported.",
          options: { accept: "video/webm" },
        }),
      ],
    }),

    defineField({
      name: "poster",
      title: "Still frame",
      type: "image",
      description:
        "Shown for the split second before the clip starts. Use a frame from the clip itself.",
      options: { hotspot: true },
      hidden: hiddenUnlessKindIs("video"),
    }),

    defineField({
      name: "alt",
      title: "Description",
      type: "string",
      description:
        "What is in the shot, in a few words. Screen readers read this out, and Google reads it too. Required.",
      validation: (rule) =>
        rule.required().min(3).warning("A few more words would help — try to describe the shot."),
    }),

    defineField({
      name: "aspectRatio",
      title: "Shape (width ÷ height)",
      type: "number",
      description:
        "0.67 for a tall portrait, 1 for a square, 1.78 for a wide film frame. The page holds the right amount of space open before the picture loads, so nothing jumps around while you scroll. Set automatically on import — only change it if you have re-cropped the file.",
      validation: (rule) =>
        rule.required().positive().max(10).error("Must be a positive number, e.g. 0.67 or 1.78."),
    }),

    defineField({
      name: "source",
      title: "Original page",
      type: "object",
      fieldset: "source",
      fields: [
        defineField({ name: "page", title: "Page", type: "string" }),
        defineField({ name: "filename", title: "Filename", type: "string" }),
      ],
      options: { columns: 2 },
    }),
  ],

  orderings: [
    {
      title: "Original page",
      name: "sourcePage",
      by: [
        { field: "source.page", direction: "asc" },
        { field: "source.filename", direction: "asc" },
      ],
    },
    {
      title: "Description A–Z",
      name: "altAsc",
      by: [{ field: "alt", direction: "asc" }],
    },
  ],

  preview: {
    select: {
      alt: "alt",
      kind: "kind",
      aspectRatio: "aspectRatio",
      image: "image",
      poster: "poster",
      page: "source.page",
    },
    prepare({ alt, kind, aspectRatio, image, poster, page }) {
      const shape =
        typeof aspectRatio === "number" ? `${aspectRatio.toFixed(2)}:1` : "no shape set";
      return {
        title: alt || "No description yet",
        subtitle: [kind === "video" ? "Clip" : "Picture", page, shape]
          .filter(Boolean)
          .join(" · "),
        media: kind === "video" ? poster : image,
      };
    },
  },
});
