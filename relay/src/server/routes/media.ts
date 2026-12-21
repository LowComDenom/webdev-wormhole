import type { Env } from "../../env";

// Inspect first 12 bytes to confirm true file type (never trust filename extensions)
export function sniffMimeType(head: Uint8Array): { mime: string; kind: "image" | "audio" } | null {
  if (head[0] === 0x89 && head[1] === 0x50 && head[2] === 0x4e && head[3] === 0x47) {
    return { mime: "image/png", kind: "image" };
  }
  if (head[0] === 0xff && head[1] === 0xd8 && head[2] === 0xff) {
    return { mime: "image/jpeg", kind: "image" };
  }
  const riff = String.fromCharCode(...head.slice(0, 4));
  const sub = String.fromCharCode(...head.slice(8, 12));
  if (riff === "RIFF" && sub === "WAVE") return { mime: "audio/wav", kind: "audio" };
  if (riff === "RIFF" && sub === "WEBP") return { mime: "image/webp", kind: "image" };
  const id3 = String.fromCharCode(...head.slice(0, 3));
  if (id3 === "ID3" || (head[0] === 0xff && ((head[1] ?? 0) & 0xe0) === 0xe0)) {
    return { mime: "audio/mpeg", kind: "audio" };
  }
  if (String.fromCharCode(...head.slice(0, 4)) === "OggS") return { mime: "audio/ogg", kind: "audio" };
  return null;
}

const MAX_UPLOAD_BYTES = 10 * 1024 * 1024; // 10 MB cap

export async function handleMediaUpload(request: Request, env: Env, userId: string): Promise<Response> {
  const form = await request.formData();
  const file = form.get("file");
  if (!(file instanceof File)) {
    return Response.json({ error: "Expected multipart form field 'file'" }, { status: 400 });
  }
  if (file.size <= 0 || file.size > MAX_UPLOAD_BYTES) {
    return Response.json({ error: "File must be between 1 byte and 10 MB" }, { status: 413 });
  }

  const head = new Uint8Array(await file.slice(0, 12).arrayBuffer());
  const detected = sniffMimeType(head);
  if (!detected) {
    return Response.json({ error: "Unsupported or spoofed file format" }, { status: 415 });
  }

  const storageKey = `${userId}/${crypto.randomUUID()}-${file.name.replace(/[^a-zA-Z0-9._-]/g, "_")}`;
  await env.MEDIA.put(storageKey, await file.arrayBuffer(), {
    httpMetadata: { contentType: detected.mime, cacheControl: "public, max-age=31536000, immutable" },
  });

  return Response.json(
    {
      storageKey,
      kind: detected.kind,
      mimeType: detected.mime,
      filename: file.name,
      byteSize: file.size,
      url: `/api/media/${encodeURIComponent(storageKey)}`,
    },
    { status: 201 }
  );
}

// Streams images and seekable audio from R2 with full HTTP 206 Partial Content Range support
export async function serveMediaRange(request: Request, env: Env, rawKey: string): Promise<Response> {
  const key = decodeURIComponent(rawKey);
  const rangeHeader = request.headers.get("Range");
  const obj = await env.MEDIA.get(key, rangeHeader ? { range: request.headers } : undefined);
  if (!obj) return new Response("Not found", { status: 404 });

  const headers = new Headers();
  obj.writeHttpMetadata(headers);
  headers.set("Accept-Ranges", "bytes");
  headers.set("ETag", obj.httpEtag);

  if (rangeHeader && obj.range && "offset" in obj.range) {
    const start = obj.range.offset ?? 0;
    const len = obj.range.length ?? obj.size - start;
    headers.set("Content-Range", `bytes ${start}-${start + len - 1}/${obj.size}`);
    headers.set("Content-Length", String(len));
    return new Response(obj.body, { status: 206, headers });
  }

  headers.set("Content-Length", String(obj.size));
  return new Response(obj.body, { status: 200, headers });
}
