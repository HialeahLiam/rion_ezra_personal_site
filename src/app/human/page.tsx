import type { Metadata } from "next";
import Section from "@/components/Section";

export const metadata: Metadata = { title: "Human" };

export default function HumanPage() {
  return (
    <Section band="bg" className="py-16">
      <h1 className="type-display text-display-lg">Human</h1>
    </Section>
  );
}
