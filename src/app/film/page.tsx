import type { Metadata } from "next";
import Section from "@/components/Section";

export const metadata: Metadata = { title: "Film" };

export default function FilmPage() {
  return (
    <Section band="bg" className="py-16">
      <h1 className="type-display text-display-lg">Film</h1>
    </Section>
  );
}
