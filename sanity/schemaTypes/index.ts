import type { SchemaTypeDefinition } from "sanity";

import { about } from "./about";
import { filmProject } from "./filmProject";
import { gallery } from "./gallery";
import { mediaItem } from "./mediaItem";
import { series } from "./series";
import { siteSettings } from "./siteSettings";

/** Document types there is only ever one of. See `structure.ts`. */
export const SINGLETON_TYPES = ["about", "siteSettings"] as const;

export const schemaTypes: SchemaTypeDefinition[] = [
  mediaItem,
  gallery,
  filmProject,
  series,
  about,
  siteSettings,
];
