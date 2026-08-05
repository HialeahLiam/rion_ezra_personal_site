import type { Metadata, Viewport } from "next";

import Studio from "./Studio";
import { dataset, isSanityConfigured } from "@/lib/sanity/env";

/**
 * Sanity Studio, mounted at /studio.
 *
 * The Studio is a single-page app that talks to Sanity from the browser, so the
 * route itself is static — there is nothing for the server to render per
 * request.
 */
export const dynamic = "force-static";

export const metadata: Metadata = {
  title: "rionezra.com — Studio",
  robots: { index: false, follow: false },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  interactiveWidget: "resizes-content",
};

export default function StudioPage() {
  if (!isSanityConfigured) {
    return <SetupNotice />;
  }

  return <Studio />;
}

/** Shown instead of a stack trace when the environment is not wired up yet. */
function SetupNotice() {
  return (
    <div className="mx-auto max-w-xl px-6 py-24 font-mono text-sm leading-relaxed text-[#28282A]">
      <h1 className="mb-6 text-2xl font-bold tracking-[-0.08em] uppercase">
        Studio not configured
      </h1>
      <p className="mb-4">
        Create a <code>.env.local</code> in the repo root with the project you
        want the Studio to open:
      </p>
      <pre className="mb-4 overflow-x-auto border border-[#28282A] p-4">
        {`NEXT_PUBLIC_SANITY_PROJECT_ID=your-project-id\nNEXT_PUBLIC_SANITY_DATASET=${dataset}`}
      </pre>
      <p>
        Run <code>npx sanity login</code> then <code>npx sanity init</code> to
        create the project, then restart the dev server. Full notes in{" "}
        <code>sanity/README.md</code>.
      </p>
    </div>
  );
}
