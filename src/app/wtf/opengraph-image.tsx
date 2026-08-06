import { OG_CONTENT_TYPE, OG_SIZE, ogCard } from "@/lib/og";

export const alt = "WTF? — About Rion Ezra";
export const size = OG_SIZE;
export const contentType = OG_CONTENT_TYPE;

export default function Image() {
  return ogCard({ title: "WTF?", subtitle: "ABOUT · RION@RIONEZRA.COM" });
}
