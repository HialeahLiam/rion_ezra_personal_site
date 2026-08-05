#!/usr/bin/env bash
# Downloads every image asset from rionezra.com at max available resolution (2500w).
# Organizes into assets/<page>/ and writes manifest.csv + youtube-embeds.txt
#
# Usage:  chmod +x download-rionezra-assets.sh && ./download-rionezra-assets.sh
# Deps:   curl (preinstalled on macOS). Nothing else.

set -uo pipefail

SITE="https://www.rionezra.com"
SITE_ID="64de8f492f9b470f1d234ad6"
OUT="assets"
MANIFEST="manifest.csv"
YT="video-embeds.txt"   # NOT youtube-embeds.txt — that file is hand-annotated
                        # and this script would clobber it on every run

# Top-level nav pages...
PAGES=("" "film" "portfolio" "human" "wtf"
# ...plus the 8 per-project pages linked from /film. Each has its own stills
# gallery (~32 unique images each) that the nav pages do not contain.
       "247" "itrd" "intro" "insane" "eloise" "anticipation" "better" "imsrry")

mkdir -p "$OUT"
echo "page,asset_key,original_filename,source_url" > "$MANIFEST"
: > "$YT"

total=0
failed=0

for page in "${PAGES[@]}"; do
  label="${page:-home}"
  echo ""
  echo "=== /$label ==="
  mkdir -p "$OUT/$label"

  html=$(curl -sL --compressed "$SITE/$page")
  if [ -z "$html" ]; then
    echo "  !! could not fetch /$label — skipping"
    continue
  fi

  # Collect video embeds on this page — YouTube AND Vimeo.
  # /itrd is Vimeo; grepping only for YouTube silently loses it.
  echo "$html" \
    | grep -oE 'youtube\.com/embed/[A-Za-z0-9_-]{11}' \
    | sed 's|youtube.com/embed/||' \
    | sort -u \
    | while read -r id; do
        [ -n "$id" ] && echo "/$label,youtube,https://youtu.be/$id" >> "$YT"
      done

  echo "$html" \
    | grep -oE 'player\.vimeo\.com/video/[0-9]+' \
    | sed 's|player.vimeo.com/video/||' \
    | sort -u \
    | while read -r id; do
        [ -n "$id" ] && echo "/$label,vimeo,https://vimeo.com/$id" >> "$YT"
      done

  # Extract unique CDN image paths, drop site chrome (favicon / logo)
  urls=$(echo "$html" \
    | grep -oE "images\.squarespace-cdn\.com/content/v1/${SITE_ID}/[0-9a-f-]+/[^\"'?\\\\ ]+" \
    | sort -u \
    | grep -viE 'favicon|\.ico$')

  count=$(echo "$urls" | grep -c . || true)
  echo "  found $count image(s)"

  echo "$urls" | while read -r path; do
    [ -z "$path" ] && continue

    fname=$(basename "$path")

    # Key on the CDN UUID, never the basename alone. /portfolio carries four
    # DISTINCT photos named Web.jpg, WEB.jpg, WEB.jpg, WEB.jpg — each under its
    # own UUID. Keyed by basename they overwrite each other, and because APFS is
    # case-insensitive by default even Web.jpg and WEB.jpg collapse together, so
    # three images vanish with no error. The 8-char UUID prefix is 1:1 with the
    # CDN path on every page.
    uuid=$(printf '%s' "$path" | sed -E 's|.*/v1/[0-9a-f]+/([0-9a-f]{8})[0-9a-f-]*/.*|\1|')
    key="${uuid}_${fname}"
    dest="$OUT/$label/$key"

    # GIFs must be pulled as-is; ?format= re-encodes and kills animation
    case "$fname" in
      *.gif|*.GIF) url="https://$path" ;;
      *)           url="https://$path?format=2500w" ;;
    esac

    if [ -f "$dest" ]; then
      echo "  = $key (already have it)"
    else
      if curl -sfL --compressed -o "$dest" "$url"; then
        size=$(du -h "$dest" | cut -f1 | tr -d ' ')
        echo "  + $key ($size)"
      else
        echo "  !! FAILED $key"
        rm -f "$dest"
        continue
      fi
    fi

    printf '%s,"%s","%s","%s"\n' "/$label" "$key" "$fname" "https://$path" >> "$MANIFEST"
  done
done

echo ""
echo "================================"
echo "Done."
echo "Images:   $(find "$OUT" -type f ! -name '.*' | wc -l | tr -d ' ') files, $(du -sh "$OUT" | cut -f1 | tr -d ' ')"
echo "Manifest: $MANIFEST"
echo "YouTube:  $YT"
echo ""
echo "Note: 'Website+GRAIN.jpg' appears under every page because it is the header"
echo "logo mark, and on / it is also the homepage overlap photo. It is a real"
echo "photograph (a phone displaying RION EZRA), NOT a grain texture — do not"
echo "filter it out downstream. All 13 copies are one CDN asset (78e68c0a); any"
echo "md5 difference between them is just WebP-vs-JPEG content negotiation."
