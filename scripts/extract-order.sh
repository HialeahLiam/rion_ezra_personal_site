#!/usr/bin/env bash
# Recovers Rion's curated gallery order from the live site.
#
# WHY THIS EXISTS: download-rionezra-assets.sh runs `sort -u` on the image URLs,
# which dedupes correctly but destroys the sequence. manifest-enriched.json is
# therefore alphabetical, NOT the order Rion arranged. Uploading in that order
# would silently scramble every gallery.
#
# This script re-fetches each page and records asset keys in DOM order.
#
# Keys are <uuid8>_<filename>, matching what download-rionezra-assets.sh writes
# to disk. Keying on the bare basename collapses the four distinct /portfolio
# photos named Web.jpg / WEB.jpg down to one entry and loses three slots from
# the sequence — see the comment in the downloader.
#
# Output: gallery-order.json
#   -> { "portfolio": ["ac37fbb5_Web.jpg", "1f0a33c2_A7R03574-Edit.jpg", ...] }
#
# Usage: ./scripts/extract-order.sh

set -uo pipefail

SITE="https://www.rionezra.com"
SITE_ID="64de8f492f9b470f1d234ad6"
ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
OUT="$ROOT/gallery-order.json"

PAGES=("" "film" "portfolio" "human" "wtf"
       "247" "itrd" "intro" "insane" "eloise" "anticipation" "better" "imsrry")

echo "{" > "$OUT"
first_page=1

for page in "${PAGES[@]}"; do
  label="${page:-home}"

  html=$(curl -sL --compressed "$SITE/$page")
  if [ -z "$html" ]; then
    echo "  !! could not fetch /$label" >&2
    continue
  fi

  # grep -oE preserves document order; awk keeps first occurrence only.
  # Deliberately NO sort here — that is the whole point of this script.
  # Dedupe on the full URL, then reduce to <uuid8>_<filename>, so two different
  # photos sharing a basename stay two entries.
  names=$(echo "$html" \
    | grep -oE "images\.squarespace-cdn\.com/content/v1/${SITE_ID}/[0-9a-f-]+/[^\"'?\\\\ ]+" \
    | grep -viE 'favicon|\.ico$' \
    | awk '!seen[$0]++' \
    | sed -E 's|.*/v1/[0-9a-f]+/([0-9a-f]{8})[0-9a-f-]*/(.*)|\1_\2|')

  count=$(echo "$names" | grep -c . || true)
  echo "/$label: $count images" >&2

  [ $first_page -eq 0 ] && echo "," >> "$OUT"
  first_page=0

  printf '  "%s": [\n' "$label" >> "$OUT"
  printf '%s\n' "$names" | awk 'NF' | awk '{ printf "%s    \"%s\"", (NR>1 ? ",\n" : ""), $0 } END { print "" }' >> "$OUT"
  printf '  ]' >> "$OUT"
done

echo "" >> "$OUT"
echo "}" >> "$OUT"

echo "" >&2
echo "Wrote $OUT" >&2
echo "Feed this to upload-to-sanity.ts as the ordering source." >&2
