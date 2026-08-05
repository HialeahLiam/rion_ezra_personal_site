import { UserIcon } from "@sanity/icons/User";
import { defineArrayMember, defineField, defineType } from "sanity";

/**
 * The About page (`/wtf`). One of a kind — there is only ever one of these.
 */
export const about = defineType({
  name: "about",
  title: "About page",
  type: "document",
  icon: UserIcon,
  fields: [
    defineField({
      name: "title",
      title: "Heading",
      type: "string",
      description: "The big line at the top of the page.",
      initialValue: "WTF?",
    }),

    defineField({
      name: "bio",
      title: "Bio",
      type: "array",
      description:
        "Write as many paragraphs as you like. Press return for a new one.",
      of: [
        defineArrayMember({
          type: "block",
          // Body copy only — headings and lists would fight the page design.
          styles: [{ title: "Paragraph", value: "normal" }],
          lists: [],
          marks: {
            decorators: [
              { title: "Bold", value: "strong" },
              { title: "Italic", value: "em" },
            ],
            annotations: [
              {
                name: "link",
                title: "Link",
                type: "object",
                fields: [
                  defineField({
                    name: "href",
                    title: "Web address",
                    type: "url",
                    validation: (rule) =>
                      rule.required().uri({ scheme: ["http", "https", "mailto"] }),
                  }),
                ],
              },
            ],
          },
        }),
      ],
    }),

    defineField({
      name: "portrait",
      title: "Photograph",
      type: "image",
      description: "Optional. A picture of you for this page.",
      options: { hotspot: true },
    }),

    defineField({
      name: "email",
      title: "Email",
      type: "string",
      description:
        "Shown as a link people can click to write to you. There is no contact form.",
      validation: (rule) => rule.required().email(),
    }),

    defineField({
      name: "instagramHandle",
      title: "Instagram",
      type: "string",
      description: "Your handle without the @ — for example rionofphoenix.",
      validation: (rule) =>
        rule.custom((value) =>
          typeof value === "string" && (value.startsWith("@") || value.includes("/"))
            ? "Just the handle, without the @ or the full address."
            : true,
        ),
    }),
  ],

  preview: {
    select: { title: "title", email: "email", media: "portrait" },
    prepare({ title, email, media }) {
      return {
        title: title || "About page",
        subtitle: email || "No email set",
        media,
      };
    },
  },
});
