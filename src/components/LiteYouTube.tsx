"use client";

import Image from "next/image";
import { useState } from "react";

/**
 * `/itrd` is a Vimeo embed and the other seven film pages are YouTube, so the
 * one player handles both. The name is kept because the YouTube case is the
 * common one and the facade technique is the same for either.
 */
export type VideoPlatform = "youtube" | "vimeo";

type LiteYouTubeProps = {
  /** YouTube video id, or Vimeo numeric id when `platform` is "vimeo". */
  videoId: string;
  /** Used as the iframe title and the facade's accessible name. */
  title: string;
  platform?: VideoPlatform;
  /** Local poster frame. Falls back to YouTube's thumbnail when omitted. */
  poster?: string;
  blurDataURL?: string;
  /** Film frames are near-16:9. */
  aspectRatio?: number;
  sizes?: string;
  className?: string;
};

const ORIGINS: Record<VideoPlatform, string[]> = {
  youtube: ["https://www.youtube-nocookie.com", "https://i.ytimg.com"],
  vimeo: [
    "https://player.vimeo.com",
    "https://i.vimeocdn.com",
    "https://f.vimeocdn.com",
  ],
};

function embedSrc(platform: VideoPlatform, videoId: string) {
  return platform === "vimeo"
    ? `https://player.vimeo.com/video/${videoId}?autoplay=1&dnt=1`
    : `https://www.youtube-nocookie.com/embed/${videoId}?autoplay=1&rel=0&modestbranding=1&playsinline=1`;
}

/**
 * Click-to-load facade. A real YouTube iframe costs roughly 1MB before anyone
 * presses play, and there are eight film pages — so until the click this is a
 * poster image and a button, and the iframe does not exist. Preconnects keep
 * the click from paying for a cold DNS + TLS handshake.
 */
export default function LiteYouTube({
  videoId,
  title,
  platform = "youtube",
  poster,
  blurDataURL,
  aspectRatio = 16 / 9,
  sizes = "100vw",
  className = "",
}: LiteYouTubeProps) {
  const [activated, setActivated] = useState(false);

  // Vimeo has no thumbnail URL that works without an API call, so a Vimeo
  // embed without a poster gets the flat black facade.
  const fallbackPoster =
    platform === "youtube"
      ? `https://i.ytimg.com/vi/${videoId}/maxresdefault.jpg`
      : null;

  return (
    <div
      className={`relative w-full overflow-hidden bg-black ${className}`}
      style={{ aspectRatio }}
    >
      {ORIGINS[platform].map((origin) => (
        <link key={origin} rel="preconnect" href={origin} />
      ))}

      {activated ? (
        <iframe
          className="absolute inset-0 h-full w-full"
          src={embedSrc(platform, videoId)}
          title={title}
          allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
          referrerPolicy="strict-origin-when-cross-origin"
          allowFullScreen
        />
      ) : (
        <button
          type="button"
          onClick={() => setActivated(true)}
          aria-label={`Play ${title}`}
          className="group absolute inset-0 h-full w-full cursor-pointer"
        >
          {poster ? (
            <Image
              src={poster}
              alt=""
              fill
              sizes={sizes}
              className="object-cover"
              {...(blurDataURL
                ? { placeholder: "blur" as const, blurDataURL }
                : {})}
            />
          ) : fallbackPoster ? (
            // Remote thumbnail, deliberately outside next/image so the embed
            // works without adding i.ytimg.com to next.config remotePatterns.
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={fallbackPoster}
              alt=""
              loading="lazy"
              className="absolute inset-0 h-full w-full object-cover"
            />
          ) : null}

          <span
            aria-hidden="true"
            className="absolute inset-0 bg-overlay opacity-0 transition-opacity duration-[140ms] ease-in-out group-hover:opacity-100"
          />

          <span
            aria-hidden="true"
            className="absolute top-1/2 left-1/2 flex size-[72px] -translate-x-1/2 -translate-y-1/2 items-center justify-center bg-black transition-transform duration-[140ms] ease-in-out group-hover:scale-105"
          >
            <svg viewBox="0 0 12 14" className="h-[22px] w-[19px] fill-white">
              <polygon points="0,0 12,7 0,14" />
            </svg>
          </span>
        </button>
      )}
    </div>
  );
}
