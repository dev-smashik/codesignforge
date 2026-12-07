import "server-only";

export const MAX_VIDEO_BYTES = 50 * 1024 * 1024;

/** Detect the real video type from its magic bytes instead of trusting the browser's declared type. */
export function videoTypeFromSignature(bytes: Uint8Array) {
  if (bytes.length >= 12 && String.fromCharCode(...bytes.slice(4, 8)) === "ftyp") return "video/mp4";
  if (bytes.length >= 4 && bytes[0] === 0x1a && bytes[1] === 0x45 && bytes[2] === 0xdf && bytes[3] === 0xa3) return "video/webm";
  if (bytes.length >= 4 && String.fromCharCode(...bytes.slice(0, 4)) === "OggS") return "video/ogg";
  return null;
}

/** Normalize a user-supplied file name so it is safe to store and display. */
export function safeVideoFileName(name: string, mimeType: string) {
  return name.replace(/[^a-zA-Z0-9._-]/g, "_").slice(0, 120) || `intro-video.${mimeType.split("/")[1]}`;
}
