import { readFile, stat } from "node:fs/promises";
import path from "node:path";
import { NextResponse } from "next/server";

/**
 * Serves the raw migration assets to /dev/components during development.
 *
 * `assets/` and `assets-video/` sit at the repo root, outside `public/`, so
 * Next will not serve them. Rather than symlink or copy 579MB into the app,
 * this reads them off disk. Development only — it is a file reader, and it has
 * no business existing in a deployed build.
 */
const ROOTS = ["assets", "assets-video"] as const;

const CONTENT_TYPES: Record<string, string> = {
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".png": "image/png",
  ".webp": "image/webp",
  ".gif": "image/gif",
  ".avif": "image/avif",
  ".mp4": "video/mp4",
  ".webm": "video/webm",
};

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ path: string[] }> },
) {
  if (process.env.NODE_ENV === "production") {
    return new NextResponse("Not found", { status: 404 });
  }

  const segments = (await params).path;
  const [root, ...rest] = segments;

  if (!ROOTS.includes(root as (typeof ROOTS)[number]) || rest.length === 0) {
    return new NextResponse("Not found", { status: 404 });
  }

  const rootDir = path.join(process.cwd(), root);
  const filePath = path.resolve(rootDir, ...rest);

  // Never let a `..` segment climb out of the asset directory.
  if (filePath !== rootDir && !filePath.startsWith(rootDir + path.sep)) {
    return new NextResponse("Forbidden", { status: 403 });
  }

  try {
    const info = await stat(filePath);
    if (!info.isFile()) return new NextResponse("Not found", { status: 404 });

    const file = await readFile(filePath);
    return new NextResponse(new Uint8Array(file), {
      headers: {
        "Content-Type":
          CONTENT_TYPES[path.extname(filePath).toLowerCase()] ??
          "application/octet-stream",
        "Content-Length": String(info.size),
        "Cache-Control": "no-store",
      },
    });
  } catch {
    return new NextResponse("Not found", { status: 404 });
  }
}
