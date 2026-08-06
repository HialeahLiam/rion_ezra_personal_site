import type { Metadata } from "next";
import Header from "@/components/Header";
import { fontVariables } from "@/lib/fonts";
import {
  SITE_DESCRIPTION,
  SITE_NAME,
  SITE_TITLE,
  SITE_URL,
} from "@/lib/site";
import "./globals.css";

export const metadata: Metadata = {
  // Makes every `alternates.canonical` and relative OG url on the site absolute.
  metadataBase: new URL(SITE_URL),
  title: {
    // Carried over from the live site, verbatim — it is what the domain
    // currently ranks on.
    default: SITE_TITLE,
    template: "%s — Rion Ezra",
  },
  description: SITE_DESCRIPTION,
  applicationName: SITE_NAME,
  authors: [{ name: SITE_NAME, url: SITE_URL }],
  creator: SITE_NAME,
  openGraph: {
    type: "website",
    siteName: SITE_NAME,
    title: SITE_TITLE,
    description: SITE_DESCRIPTION,
    url: "/",
    locale: "en_US",
  },
  twitter: {
    // Without this the generated opengraph-image is served as a small square.
    card: "summary_large_image",
  },
  robots: { index: true, follow: true },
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
