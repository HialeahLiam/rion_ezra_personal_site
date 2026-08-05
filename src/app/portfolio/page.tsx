import type { Metadata } from "next";
import Section from "@/components/Section";

export const metadata: Metadata = { title: "Portfolio" };

export default function PortfolioPage() {
  return (
    <Section band="bg" className="py-16">
      <h1 className="type-display text-display-lg">Portfolio</h1>
    </Section>
  );
}
