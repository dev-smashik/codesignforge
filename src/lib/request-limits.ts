/** Read at most maxBytes from a request, including when Content-Length is absent. */
export async function readLimitedBody(request: Request, maxBytes: number): Promise<Uint8Array> {
  const length = request.headers.get("content-length");
  if (length && (!/^\d+$/.test(length) || Number(length) > maxBytes)) throw new Error("Body too large");
  if (!request.body) return new Uint8Array();
  const reader = request.body.getReader();
  const chunks: Uint8Array[] = [];
  let size = 0;
  try {
    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      size += value.byteLength;
      if (size > maxBytes) {
        await reader.cancel().catch(() => {});
        throw new Error("Body too large");
      }
      chunks.push(value);
    }
  } finally {
    reader.releaseLock();
  }
  const body = new Uint8Array(size);
  let offset = 0;
  for (const chunk of chunks) { body.set(chunk, offset); offset += chunk.byteLength; }
  return body;
}

export async function readLimitedText(request: Request, maxBytes: number) {
  return new TextDecoder("utf-8", { fatal: true }).decode(await readLimitedBody(request, maxBytes));
}

export async function readLimitedForm(request: Request, maxBytes: number) {
  const bytes = await readLimitedBody(request, maxBytes);
  return new Response(new Uint8Array(bytes).buffer, { headers: { "content-type": request.headers.get("content-type") || "" } }).formData();
}
