import { randomUUID } from "node:crypto";
import { NextResponse } from "next/server";
import { isAdminSessionValid } from "@/lib/admin-auth";
import { auditLog } from "@/lib/audit-log";
import { prisma } from "@/lib/prisma";

export const runtime = "nodejs";

const MAX_IMAGE_BYTES = 10 * 1024 * 1024;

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
  catch { return NextResponse.json({ error: "Choose a valid image file." }, { status: 400 }); }
  const file = form.get("image");
  if (!(file instanceof File) || file.size === 0) return NextResponse.json({ error: "Choose an image file first." }, { status: 400 });
  if (file.size > MAX_IMAGE_BYTES) return NextResponse.json({ error: "Image must be 10 MB or smaller." }, { status: 413 });

  const bytes = new Uint8Array(await file.arrayBuffer());
  const mimeType = imageTypeFromSignature(bytes);
  if (!mimeType) return NextResponse.json({ error: "Use a PNG, JPEG, WebP, or GIF image." }, { status: 415 });

  const id = randomUUID();
  const extension = mimeType === "image/jpeg" ? "jpg" : mimeType.split("/")[1];
  const fileName = file.name.replace(/[^a-zA-Z0-9._-]/g, "_").slice(0, 110) || `service-image.${extension}`;
  try {
    await prisma.imageAsset.create({ data: { id, fileName, mimeType, data: bytes } });
    auditLog("admin.image.upload", { id, fileName, size: file.size });
    return NextResponse.json({ src: `/api/media/images/${id}`, fileName, size: file.size });
  } catch (error) {
    console.error("Could not store uploaded image.", error);
    return NextResponse.json({ error: "Could not save the image. Check the database connection and apply migrations." }, { status: 503 });
  }
}
