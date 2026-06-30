import { NextResponse } from "next/server";
import { auditListing } from "@/lib/anthropic";

export const runtime = "nodejs";
export const maxDuration = 60;

const MAX_PHOTOS = 8;

interface Body {
  title?: string;
  description?: string;
  photos?: string[]; // data URLs: data:image/jpeg;base64,XXXX
}

function parseDataUrl(dataUrl: string): { media_type: string; data: string } | null {
  const match = /^data:(image\/(?:jpeg|png|webp|gif));base64,(.+)$/.exec(dataUrl);
  if (!match) return null;
  return { media_type: match[1], data: match[2] };
}

export async function POST(req: Request) {
  try {
    const { title = "", description = "", photos = [] } = (await req.json()) as Body;

    if (!Array.isArray(photos) || photos.length === 0) {
      return NextResponse.json(
        { error: "Upload at least one listing photo." },
        { status: 400 },
      );
    }

    const images = photos
      .slice(0, MAX_PHOTOS)
      .map(parseDataUrl)
      .filter((x): x is { media_type: string; data: string } => x !== null);

    if (images.length === 0) {
      return NextResponse.json(
        { error: "Could not read the uploaded photos. Use JPG, PNG, or WebP." },
        { status: 400 },
      );
    }

    const audit = await auditListing({ title, description, images });
    return NextResponse.json({ audit });
  } catch (err) {
    console.error("[audit]", err);
    const message = err instanceof Error ? err.message : "Audit failed.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
