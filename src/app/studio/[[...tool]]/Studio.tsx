"use client";

import { NextStudio } from "next-sanity/studio";

import config from "../../../../sanity/sanity.config";

/**
 * The Studio behind a client boundary.
 *
 * `sanity` cannot be resolved under React's `react-server` condition — parts of
 * it pull in packages that only ship a browser build. Importing the config here
 * rather than in `page.tsx` keeps the whole Studio out of the server graph.
 */
export default function Studio() {
  return <NextStudio config={config} />;
}
