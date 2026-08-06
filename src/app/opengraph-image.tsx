import { OG_CONTENT_TYPE, OG_SIZE, ogCard } from "@/lib/og";

export const alt = "Rion Ezra — Director, Producer, Photographer";
export const size = OG_SIZE;
export const contentType = OG_CONTENT_TYPE;

/** Inherited by every route that does not define its own card. */
export default function Image() {
  return ogCard({
    title: "Rion Ezra",
    subtitle: "DIRECTOR | PRODUCER | PHOTOGRAPHER",
  });
}
