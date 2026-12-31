import { randomUUID } from "node:crypto";
import { NextResponse } from "next/server";
import sharp, { type Metadata } from "sharp";
import { isAdminSessionValid } from "@/lib/admin-auth";
import { auditLog } from "@/lib/audit-log";
import { prisma } from "@/lib/prisma";

export const runtime = "nodejs";

const MAX_IMAGE_BYTES = 10 * 1024 * 1024;
const MAX_IMAGE_PIXELS = 100_000_000;
const MAX_DIMENSION = 2560;
const WEBP_QUALITY = 85;

// Guards every sharp decode against decompression bombs.
const decode = (bytes: Uint8Array) => sharp(bytes, { limitInputPixels: MAX_IMAGE_PIXELS });

function isPixelLimitError(error: unknown) {
  return error instanceof Error && /pixel limit/i.test(error.message);
}

function imageTypeFromSignature(bytes: Uint8Array) {
  if (bytes.length >= 8 && bytes[0] === 0x89 && bytes[1] === 0x50 && bytes[2] === 0x4e && bytes[3] === 0x47) return "image/png";
  if (bytes.length >= 3 && bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) return "image/jpeg";
  if (bytes.length >= 12 && String.fromCharCode(...bytes.slice(0, 4)) === "RIFF" && String.fromCharCode(...bytes.slice(8, 12)) === "WEBP") return "image/webp";
  if (bytes.length >= 6 && ["GIF87a", "GIF89a"].includes(String.fromCharCode(...bytes.slice(0, 6)))) return "image/gif";
  return null;
}

export async function POST(request: Request) {
  if (!(await isAdminSessionValid())) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const declaredLength = Number(request.headers.get("content-length") ?? 0);
  if (declaredLength > MAX_IMAGE_BYTES + 1024 * 1024) return NextResponse.json({ error: "Image must be 10 MB or smaller." }, { status: 413 });

  let form: FormData;
  try { form = await request.formData(); }
  catch (error) {
    console.warn("Could not parse image upload form.", error instanceof Error ? error.message : error);
    return NextResponse.json({ error: "Choose a valid image file." }, { status: 400 });
  }
  const file = form.get("image");
  const artwork = form.get("purpose") === "project-artwork";
  if (!(file instanceof File) || file.size === 0) return NextResponse.json({ error: "Choose an image file first." }, { status: 400 });
  if (file.size > MAX_IMAGE_BYTES) return NextResponse.json({ error: "Image must be 10 MB or smaller." }, { status: 413 });

  const bytes = new Uint8Array(await file.arrayBuffer());
  const mimeType = imageTypeFromSignature(bytes);
  if (!mimeType) return NextResponse.json({ error: "Use a PNG, JPEG, WebP, or GIF image." }, { status: 415 });

  // Validate the actual decodable format instead of trusting the MIME type or
  // file extension. This also enforces the 100 MP decode limit.
  let meta: Metadata;
  try {
    meta = await decode(bytes).metadata();
  } catch (error) {
    if (isPixelLimitError(error)) return NextResponse.json({ error: "Image dimensions are too large (max 100 megapixels)." }, { status: 413 });
    return NextResponse.json({ error: "The file is not a valid image." }, { status: 415 });
  }
  const expectedFormat = mimeType === "image/jpeg" ? "jpeg" : mimeType.split("/")[1];
  if (!meta.format || meta.format !== expectedFormat) {
    return NextResponse.json({ error: "The file content does not match a supported image format." }, { status: 415 });
  }

  // PNG/JPEG become WebP (resized to at most 2560px, EXIF/GPS stripped by
  // sharp's default metadata handling, transparency kept). WebP and animated
  // GIF are stored untouched.
  let storedBytes = bytes;
  let storedMimeType = mimeType;
  if (mimeType === "image/png" || mimeType === "image/jpeg") {
    try {
      const converted = await decode(bytes)
        .rotate() // apply EXIF orientation before dropping the metadata
        .resize({ width: MAX_DIMENSION, height: artwork ? 16000 : MAX_DIMENSION, fit: "inside", withoutEnlargement: true })
        .webp({ quality: WEBP_QUALITY })
        .toBuffer();
      storedBytes = new Uint8Array(converted);
      storedMimeType = "image/webp";
    } catch (error) {
      if (isPixelLimitError(error)) return NextResponse.json({ error: "Image dimensions are too large (max 100 megapixels)." }, { status: 413 });
      return NextResponse.json({ error: "Could not process this image. Try another file." }, { status: 415 });
    }
  }

  const id = randomUUID();
  const extension = storedMimeType === "image/jpeg" ? "jpg" : storedMimeType.split("/")[1];
  // Normalize the display name to the format that is actually stored.
  const baseName = file.name.replace(/\.[^.]+$/, "").replace(/[^a-zA-Z0-9._-]/g, "_").slice(0, 100) || "service-image";
  const fileName = `${baseName}.${extension}`;

  try {
    // Stored only after processing succeeded: a sharp failure can never leave a
    // partial or orphaned database record.
    await prisma.imageAsset.create({ data: { id, fileName, mimeType: storedMimeType, data: storedBytes } });
    auditLog("admin.image.upload", { id, fileName, mimeType: storedMimeType, size: storedBytes.byteLength, sourceMimeType: mimeType, sourceSize: file.size });
    return NextResponse.json({ src: `/api/media/images/${id}`, fileName, mimeType: storedMimeType, size: storedBytes.byteLength });
  } catch (error) {
    console.error("Could not store uploaded image.", error);
    return NextResponse.json({ error: "Could not save the image. Check the database connection and apply migrations." }, { status: 503 });
  }
}
