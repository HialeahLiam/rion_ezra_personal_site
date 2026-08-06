import { OG_CONTENT_TYPE, OG_SIZE, ogCard } from "@/lib/og";

export const alt = "Film — Rion Ezra";
export const size = OG_SIZE;
export const contentType = OG_CONTENT_TYPE;

export default function Image() {
  return ogCard({ title: "Film", subtitle: "DIRECTED AND PRODUCED BY RION EZRA" });
}
