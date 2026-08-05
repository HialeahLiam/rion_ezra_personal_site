// @sanity/icons v5 only exports `Icon` from its root — individual icons come
// from their own subpath.
import { CogIcon } from "@sanity/icons/Cog";
import { ImageIcon } from "@sanity/icons/Image";
import { ImagesIcon } from "@sanity/icons/Images";
import { PlayIcon } from "@sanity/icons/Play";
import { StackCompactIcon } from "@sanity/icons/StackCompact";
import { UserIcon } from "@sanity/icons/User";
import type { StructureResolver } from "sanity/structure";

/**
 * The left-hand menu of the Studio.
 *
 * Written for someone who has never used a CMS: the two one-of-a-kind pages
 * open straight into their form instead of into a list of one, and everything
 * else is grouped by what it is rather than by document type.
 */
export const structure: StructureResolver = (S) =>
  S.list()
    .title("rionezra.com")
    .items([
      S.listItem()
        .title("Site settings")
        .id("siteSettings")
        .icon(CogIcon)
        .child(
          S.document()
            .schemaType("siteSettings")
            .documentId("siteSettings")
            .title("Site settings"),
        ),

      S.listItem()
        .title("About page")
        .id("about")
        .icon(UserIcon)
        .child(S.document().schemaType("about").documentId("about").title("About page")),

      S.divider(),

      S.listItem()
        .title("Galleries")
        .icon(ImagesIcon)
        .schemaType("gallery")
        .child(S.documentTypeList("gallery").title("Galleries")),

      S.listItem()
        .title("Films")
        .icon(PlayIcon)
        .schemaType("filmProject")
        .child(
          S.documentTypeList("filmProject")
            .title("Films")
            .defaultOrdering([{ field: "title", direction: "asc" }]),
        ),

      S.listItem()
        .title("Series")
        .icon(StackCompactIcon)
        .schemaType("series")
        .child(S.documentTypeList("series").title("Series")),

      S.divider(),

      // The media library is mostly filled by the import script. It is here so
      // a single picture can be found and fixed, not for day-to-day browsing.
      S.listItem()
        .title("All media")
        .icon(ImageIcon)
        .schemaType("mediaItem")
        .child(
          S.list()
            .title("All media")
            .items([
              S.listItem()
                .title("Everything")
                .icon(ImageIcon)
                .child(
                  S.documentTypeList("mediaItem")
                    .title("Everything")
                    .defaultOrdering([
                      { field: "source.page", direction: "asc" },
                      { field: "source.filename", direction: "asc" },
                    ]),
                ),
              S.listItem()
                .title("Pictures")
                .icon(ImageIcon)
                .child(
                  S.documentTypeList("mediaItem")
                    .title("Pictures")
                    .filter('_type == "mediaItem" && kind == "image"'),
                ),
              S.listItem()
                .title("Looping clips")
                .icon(PlayIcon)
                .child(
                  S.documentTypeList("mediaItem")
                    .title("Looping clips")
                    .filter('_type == "mediaItem" && kind == "video"'),
                ),
              S.listItem()
                .title("Missing a description")
                .icon(ImageIcon)
                .child(
                  S.documentTypeList("mediaItem")
                    .title("Missing a description")
                    .filter('_type == "mediaItem" && !defined(alt)'),
                ),
            ]),
        ),
    ]);
