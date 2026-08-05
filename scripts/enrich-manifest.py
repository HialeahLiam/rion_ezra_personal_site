#!/usr/bin/env python3
"""Builds manifest-enriched.json (and .csv) from manifest.csv + the files on disk.

Reads real pixel dimensions off each downloaded file rather than trusting the
CDN, because Squarespace serves ?format=2500w as WebP or JPEG depending on
content negotiation and the encoding differs run to run.

Assets are keyed on `assetKey` (<uuid8>_<filename>), never on the bare
basename: /portfolio carries four distinct photos named Web.jpg / WEB.jpg, and
on a case-insensitive filesystem the basename collapses all four into one.

Output rows are emitted in gallery-order.json order — Rion's curated sequence —
so the manifest no longer contradicts it. gallery-order.json stays the single
ordering authority; this script follows it.

Usage: python3 scripts/enrich-manifest.py
Deps:  ffprobe (brew install ffmpeg), sips (preinstalled). Nothing else.
"""

import csv
import json
import os
import re
import subprocess
import sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
ASSETS = os.path.join(ROOT, "assets")


def probe(path):
    """(width, height, codec, nb_frames) — ffprobe first, sips as fallback."""
    try:
        out = subprocess.run(
            ["ffprobe", "-v", "error", "-select_streams", "v:0",
             "-show_entries", "stream=width,height,codec_name,nb_frames",
             "-of", "json", path],
            capture_output=True, text=True, timeout=60,
        ).stdout
        s = (json.loads(out).get("streams") or [{}])[0]
        if s.get("width"):
            return (int(s["width"]), int(s["height"]),
                    (s.get("codec_name") or "").lower(),
                    int(s.get("nb_frames") or 1))
    except Exception:
        pass

    try:
        out = subprocess.run(["sips", "-g", "pixelWidth", "-g", "pixelHeight",
                              "-g", "format", path],
                             capture_output=True, text=True, timeout=60).stdout
        g = dict(re.findall(r"^\s*(\w+):\s*(\S+)$", out, re.M))
        return (int(g["pixelWidth"]), int(g["pixelHeight"]),
                g.get("format", "").lower(), 1)
    except Exception:
        return None


CODEC_TO_FORMAT = {"mjpeg": "JPEG", "jpeg": "JPEG", "jpg": "JPEG",
                   "png": "PNG", "webp": "WEBP", "gif": "GIF"}


def main():
    order_path = os.path.join(ROOT, "gallery-order.json")
    if not os.path.exists(order_path):
        sys.exit("gallery-order.json missing — run scripts/extract-order.sh first")
    order = json.load(open(order_path))

    # (page, assetKey) -> (originalFilename, uuid, sourceUrl)
    meta = {}
    with open(os.path.join(ROOT, "manifest.csv")) as fh:
        for row in csv.DictReader(fh):
            page = row["page"].lstrip("/")
            m = re.search(r"/v1/[0-9a-f]+/([0-9a-f-]{36})/", row["source_url"])
            meta[(page, row["asset_key"])] = (
                row["original_filename"], m.group(1) if m else "", row["source_url"])

    records, missing, unprobed = [], [], []
    for page, keys in order.items():
        for key in keys:
            path = os.path.join(ASSETS, page, key)
            if not os.path.exists(path):
                missing.append(f"{page}/{key}")
                continue
            info = probe(path)
            if not info:
                unprobed.append(f"{page}/{key}")
                continue
            w, h, codec, frames = info
            orig, uuid, url = meta.get((page, key), (key.split("_", 1)[-1], "", ""))
            ratio = round(w / h, 4)
            records.append({
                "page": page,
                "assetKey": key,
                "originalFilename": orig,
                "uuid": uuid,
                "width": w,
                "height": h,
                "aspectRatio": ratio,
                "orientation": "square" if w == h else ("landscape" if w > h else "portrait"),
                "animated": codec == "gif" and frames > 1,
                "format": CODEC_TO_FORMAT.get(codec, codec.upper()),
                "bytes": os.path.getsize(path),
                "sourceUrl": url,
            })

    with open(os.path.join(ROOT, "manifest-enriched.json"), "w") as fh:
        json.dump(records, fh, indent=1)
        fh.write("\n")

    cols = list(records[0].keys())
    with open(os.path.join(ROOT, "manifest-enriched.csv"), "w", newline="") as fh:
        wr = csv.DictWriter(fh, fieldnames=cols)
        wr.writeheader()
        wr.writerows(records)

    print(f"{len(records)} assets across {len(order)} pages")
    for page in order:
        print(f"  {page:<14} {sum(1 for r in records if r['page'] == page)}")
    if missing:
        print(f"\n!! {len(missing)} in gallery-order.json but not on disk:")
        for m in missing[:20]:
            print("   ", m)
    if unprobed:
        print(f"\n!! {len(unprobed)} could not be probed:")
        for u in unprobed[:20]:
            print("   ", u)


if __name__ == "__main__":
    main()
