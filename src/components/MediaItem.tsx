import Image from "next/image";

type MediaBase = {
  /** Reserved before load so nothing shifts. Comes from manifest-enriched.json. */
  aspectRatio: number;
  /** Required on every media item — see the Sanity `mediaItem` schema. */
  alt: string;
  className?: string;
};

export type MediaImageProps = MediaBase & {
  kind?: "image";
  src: string;
  /** Tiny base64 preview. Without it the placeholder is skipped, not faked. */
  blurDataURL?: string;
  /** Skip optimization — animated GIFs must pass through untouched. */
  unoptimized?: boolean;
  priority?: boolean;
  sizes?: string;
};

export type MediaVideoProps = MediaBase & {
  kind: "video";
  /** mp4 source. Converted from GIF by scripts/convert-gifs.sh. */
  src: string;
  /** webm source, offered first — smaller where it is supported. */
  webmSrc?: string;
  poster?: string;
};

export type MediaItemProps = MediaImageProps | MediaVideoProps;

/**
 * Default `sizes` for a full-bleed 3-up grid that drops to 2-up under 768px.
 * Pass an explicit `sizes` for any other layout.
 */
export const GALLERY_SIZES = "(max-width: 768px) 50vw, 33vw";

/**
 * One image *or* one looping video, in a box whose height is reserved from its
 * aspect ratio before anything loads. `/portfolio` is 21,000px tall with 97
 * mixed-ratio images — without the reservation the scroll jumps violently.
 */
export default function MediaItem(props: MediaItemProps) {
  const { aspectRatio, alt, className = "" } = props;

  // A bad ratio would collapse the box to zero height and reintroduce the
  // shift this component exists to prevent. Fall back to square.
  const ratio = aspectRatio > 0 ? aspectRatio : 1;

  return (
    <div
      className={`relative w-full overflow-hidden bg-ink/5 ${className}`}
      style={{ aspectRatio: ratio }}
    >
      {props.kind === "video" ? (
        <video
          className="absolute inset-0 h-full w-full object-cover"
          poster={props.poster}
          aria-label={alt}
          autoPlay
          muted
          loop
          playsInline
          preload="metadata"
        >
          {props.webmSrc ? <source src={props.webmSrc} type="video/webm" /> : null}
          <source src={props.src} type="video/mp4" />
        </video>
      ) : (
        <Image
          src={props.src}
          alt={alt}
          fill
          sizes={props.sizes ?? GALLERY_SIZES}
          priority={props.priority}
          unoptimized={props.unoptimized}
          className="object-cover"
          {...(props.blurDataURL
            ? { placeholder: "blur" as const, blurDataURL: props.blurDataURL }
            : {})}
        />
      )}
    </div>
  );
}
