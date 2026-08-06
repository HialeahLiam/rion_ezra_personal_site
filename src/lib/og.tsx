import { readFile } from "node:fs/promises";
import path from "node:path";
import { ImageResponse } from "next/og";
import { SITE_TITLE } from "./site";

/**
 * The shared Open Graph card.
 *
 * Type only, no photographs. The site's identity is the compressed display type
 * on a near-white canvas, and a card built out of that reads as Rion's at
 * thumbnail size where a cropped image would not. It also renders without
 * touching the CMS, so a link preview cannot break because a query was slow.
 */

export const OG_SIZE = { width: 1200, height: 630 };
export const OG_CONTENT_TYPE = "image/png";

/**
 * Satori cannot read woff2 and cannot apply a variable font's axes, so the two
 * families are vendored as static TrueType instances — Archivo already
 * instanced at Expanded (wdth 125) 700, which is the width the site sets in
 * CSS. Substituting the normal width here would lose most of the compression.
 */
const FONT_DIR = path.join(process.cwd(), "public", "fonts");

async function fonts() {
  const [display, accent] = await Promise.all([
    readFile(path.join(FONT_DIR, "Archivo-Expanded-700.ttf")),
    readFile(path.join(FONT_DIR, "CourierPrime-400.ttf")),
  ]);

  return [
    { name: "Archivo", data: display, weight: 700 as const, style: "normal" as const },
    { name: "Courier Prime", data: accent, weight: 400 as const, style: "normal" as const },
  ];
}

type CardOptions = {
  /** The display line. Uppercased and tracked to -0.08em, as on the site. */
  title: string;
  /** Optional courier line under the rule. */
  subtitle?: string;
};

export async function ogCard({ title, subtitle }: CardOptions) {
  // Long titles would otherwise overflow the card at the display size; step it
  // down instead of letting satori clip.
  const fontSize = title.length > 22 ? 84 : title.length > 12 ? 112 : 140;

  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          background: "#FAFAFA",
          padding: "64px 72px",
        }}
      >
        {/* The header mark: a small black square, as on every page. */}
        <div style={{ display: "flex", width: 44, height: 44, background: "#000000" }} />

        <div style={{ display: "flex", flexDirection: "column" }}>
          <div
            style={{
              display: "flex",
              fontFamily: "Archivo",
              fontWeight: 700,
              fontSize,
              lineHeight: 0.95,
              letterSpacing: "-0.08em",
              color: "#000000",
              textTransform: "uppercase",
            }}
          >
            {title.toUpperCase()}
          </div>

          {subtitle ? (
            <div
              style={{
                display: "flex",
                marginTop: 28,
                fontFamily: "Courier Prime",
                fontSize: 26,
                letterSpacing: "0.02em",
                color: "#28282A",
              }}
            >
              {subtitle}
            </div>
          ) : null}
        </div>

        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            borderTop: "2px solid #28282A",
            paddingTop: 20,
            fontFamily: "Courier Prime",
            fontSize: 22,
            letterSpacing: "0.02em",
            color: "#28282A",
          }}
        >
          <div style={{ display: "flex" }}>RION EZRA</div>
          <div style={{ display: "flex" }}>{SITE_TITLE.toUpperCase()}</div>
        </div>
      </div>
    ),
    { ...OG_SIZE, fonts: await fonts() },
  );
}
