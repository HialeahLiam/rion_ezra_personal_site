import type { Metadata } from "next";
import Section from "@/components/Section";

export const metadata: Metadata = { title: "WTF?" };

export default function WtfPage() {
  return (
    <Section band="bg" className="py-16">
      <h1 className="type-display text-display-lg">WTF?</h1>
    </Section>
  );
}
