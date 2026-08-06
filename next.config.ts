import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  images: {
    // Every picture on the site is served from the Sanity asset CDN. The
    // pathname is scoped to this project so another project's assets cannot be
    // proxied through our optimizer.
    remotePatterns: [
      {
        protocol: "https",
        hostname: "cdn.sanity.io",
        pathname: `/images/${process.env.NEXT_PUBLIC_SANITY_PROJECT_ID ?? "**"}/**`,
      },
    ],
  },
};

export default nextConfig;
