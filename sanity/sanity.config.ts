import { visionTool } from "@sanity/vision";
import { defineConfig } from "sanity";
import { structureTool } from "sanity/structure";

import { apiVersion, dataset, projectId } from "../src/lib/sanity/env";
import { SINGLETON_TYPES, schemaTypes } from "./schemaTypes";
import { structure } from "./structure";

const singletons: readonly string[] = SINGLETON_TYPES;

export default defineConfig({
  name: "rionezra",
  title: "rionezra.com",
  basePath: "/studio",

  projectId,
  dataset,

  plugins: [
    structureTool({ structure }),
    // Query playground. Handy for us, meaningless to Rion — so it is only
    // mounted outside production builds.
    ...(process.env.NODE_ENV === "development"
      ? [visionTool({ defaultApiVersion: apiVersion })]
      : []),
  ],

  schema: {
    types: schemaTypes,
    // Keep "About page" and "Site settings" out of the global create menu —
    // there is exactly one of each and they already live in the sidebar.
    templates: (prev) =>
      prev.filter((template) => !singletons.includes(template.schemaType)),
  },

  document: {
    // No deleting or duplicating the one-of-a-kind pages.
    actions: (prev, { schemaType }) =>
      singletons.includes(schemaType)
        ? prev.filter(
            ({ action }) =>
              action && ["publish", "discardChanges", "restore"].includes(action),
          )
        : prev,

    newDocumentOptions: (prev) =>
      prev.filter((item) => !singletons.includes(item.templateId)),
  },
});
