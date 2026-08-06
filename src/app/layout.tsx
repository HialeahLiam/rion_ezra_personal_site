import type { Metadata } from "next";
import Header from "@/components/Header";
import { fontVariables } from "@/lib/fonts";
import { imageUrl } from "@/lib/media";
import {
  getGalleryBySlug,
  getSiteSettings,
  isSanityConfigured,
} from "@/lib/sanity";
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

/**
 * The header mark is the Website+GRAIN phone photograph — the same asset on
 * every page of the original site. Preferred source is `siteSettings.logo`;
 * until an editor sets that, fall back to the home gallery's single item,
 * which is the same photograph. Failures degrade to the plain square rather
 * than taking down every route.
 */
async function getLogoUrl(): Promise<string | null> {
  if (!isSanityConfigured) return null;
  try {
    const settings = await getSiteSettings();
    const fromSettings = settings?.logo ? imageUrl(settings.logo, 90) : null;
    if (fromSettings) return fromSettings;

    const home = await getGalleryBySlug("home");
    const item = home?.media?.[0];
    return item?.image ? imageUrl(item.image, 90) : null;
  } catch {
    return null;
  }
}

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const logoUrl = await getLogoUrl();

  return (
    <html lang="en" className={`${fontVariables} h-full antialiased`}>
      <body className="flex min-h-full flex-col">
        <Header logoUrl={logoUrl} />
        <main className="flex-1 pt-header">{children}</main>
      </body>
    </html>
  );
}
