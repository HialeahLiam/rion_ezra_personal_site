import type { Metadata } from "next";
import Header from "@/components/Header";
import { fontVariables } from "@/lib/fonts";
import "./globals.css";

export const metadata: Metadata = {
  title: {
    default: "Los Angeles based Photographer and Commercial Director",
    template: "%s — Rion Ezra",
  },
  description:
    "Rion Ezra — Director, Producer and Photographer based in Los Angeles.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className={`${fontVariables} h-full antialiased`}>
      <body className="flex min-h-full flex-col">
        <Header />
        <main className="flex-1 pt-header">{children}</main>
      </body>
    </html>
  );
}
