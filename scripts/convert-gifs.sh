#!/usr/bin/env bash
# Converts every animated GIF in assets/ to mp4 + webm.
# 20 GIFs, ~100MB → expect ~10MB total. Originals are left untouched.
#
# Usage: ./scripts/convert-gifs.sh
# Deps:  ffmpeg   (brew install ffmpeg)

set -uo pipefail

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
SRC="$ROOT/assets"
OUT="$ROOT/assets-video"

if ! command -v ffmpeg >/dev/null 2>&1; then
  echo "ffmpeg not found. Install it with:  brew install ffmpeg"
  exit 1
fi

mkdir -p "$OUT"
before=0; after=0; n=0; failed=0

# GIFs decode to gbrap (RGB + alpha). Neither libx264 nor libvpx-vp9 accepts
# that, and yuv420p needs even dimensions — several of these are 400x225, whose
# height is odd. Both encoders get the same treatment; alpha is flattened, which
# is what we want for a full-frame <video> loop.
SCALE="scale=trunc(iw/2)*2:trunc(ih/2)*2"

# Reports a non-empty output, so a silently-failed encode can't pass as success.
check() {
  if [ -s "$1" ]; then
    echo "    $2 ok"
  else
    echo "    $2 FAILED"
    rm -f "$1"
    failed=$((failed + 1))
  fi
}

while IFS= read -r gif; do
  rel="${gif#"$SRC"/}"
  dir="$OUT/$(dirname "$rel")"
  base="$(basename "$gif")"
  base="${base%.*}"
  mkdir -p "$dir"

  sz=$(stat -f%z "$gif" 2>/dev/null || stat -c%s "$gif")
  before=$((before + sz))
  n=$((n + 1))

  echo ""
  echo "[$n] $rel  ($((sz / 1024 / 1024))MB)"

  # yuv420p + even dimensions = required for Safari/iOS playback
  ffmpeg -nostdin -loglevel error -y -i "$gif" \
    -movflags faststart -pix_fmt yuv420p \
    -vf "$SCALE" \
    -c:v libx264 -crf 23 -preset slow -an \
    "$dir/$base.mp4"
  check "$dir/$base.mp4" "mp4 "

  ffmpeg -nostdin -loglevel error -y -i "$gif" \
    -pix_fmt yuv420p \
    -vf "$SCALE" \
    -c:v libvpx-vp9 -crf 34 -b:v 0 -an \
    "$dir/$base.webm"
  check "$dir/$base.webm" "webm"

  # Poster frame for the video element
  ffmpeg -nostdin -loglevel error -y -i "$gif" -vframes 1 \
    "$dir/$base-poster.jpg"
  check "$dir/$base-poster.jpg" "poster"

  for f in "$dir/$base.mp4" "$dir/$base.webm"; do
    [ -f "$f" ] && after=$((after + $(stat -f%z "$f" 2>/dev/null || stat -c%s "$f")))
  done
done < <(find "$SRC" -type f \( -iname '*.gif' \) | sort)

echo ""
echo "================================"
echo "Converted $n GIF(s)"
echo "Before: $((before / 1024 / 1024))MB"
echo "After:  $((after / 1024 / 1024))MB (mp4 + webm)"
if [ "$before" -gt 0 ]; then
  echo "Saved:  $(( (before - after) / 1024 / 1024 ))MB ($(( 100 - (after * 100 / before) ))% smaller)"
fi
echo "Output: assets-video/"
if [ "$failed" -gt 0 ]; then
  echo ""
  echo "WARNING: $failed output(s) failed and were removed. Scroll up for the ffmpeg errors."
  exit 1
fi
echo ""
echo "Serve as: <video autoplay muted loop playsinline poster='...-poster.jpg'>"
