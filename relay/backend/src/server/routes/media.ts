import type { Env } from "../../env";

export function sniffMimeType(h: Uint8Array): { mime: string; kind: "image" | "audio" } | null {
  if (h[0] === 0x89 && h[1] === 0x50 && h[2] === 0x4e && h[3] === 0x47) return { mime: "image/png", kind: "image" };
  if (h[0] === 0xff && h[1] === 0xd8 && h[2] === 0xff) return { mime: "image/jpeg", kind: "image" };
  const riff = String.fromCharCode(...h.slice(0, 4)), sub = String.fromCharCode(...h.slice(8, 12));
  if (riff === "RIFF" && sub === "WAVE") return { mime: "audio/wav", kind: "audio" };
  if (riff === "RIFF" && sub === "WEBP") return { mime: "image/webp", kind: "image" };
  if (String.fromCharCode(...h.slice(0, 3)) === "ID3" || (h[0] === 0xff && ((h[1] ?? 0) & 0xe0) === 0xe0)) return { mime: "audio/mpeg", kind: "audio" };
  return riff === "OggS" ? { mime: "audio/ogg", kind: "audio" } : null;
}

const MAX_UPLOAD_BYTES = 10 * 1024 * 1024;

export async function handleMediaUpload(request: Request, env: Env, userId: string): Promise<Response> {
  const file = (await request.formData()).get("file");
  if (!(file instanceof File)) return Response.json({ error: "Expected multipart form field 'file'" }, { status: 400 });
  if (file.size <= 0 || file.size > MAX_UPLOAD_BYTES) return Response.json({ error: "File must be between 1 byte and 10 MB" }, { status: 413 });

  const detected = sniffMimeType(new Uint8Array(await file.slice(0, 12).arrayBuffer()));
  if (!detected) return Response.json({ error: "Unsupported or spoofed file format" }, { status: 415 });

  const storageKey = `${userId}/${crypto.randomUUID()}-${file.name.replace(/[^a-zA-Z0-9._-]/g, "_")}`;
  await env.MEDIA.put(storageKey, await file.arrayBuffer(), {
    httpMetadata: { contentType: detected.mime, cacheControl: "public, max-age=31536000, immutable" },
  });
  return Response.json({ storageKey, kind: detected.kind, mimeType: detected.mime, filename: file.name, byteSize: file.size, url: `/api/media/${encodeURIComponent(storageKey)}` }, { status: 201 });
}

export async function serveMediaRange(request: Request, env: Env, rawKey: string): Promise<Response> {
  const rangeHeader = request.headers.get("Range");
  const obj = await env.MEDIA.get(decodeURIComponent(rawKey), rangeHeader ? { range: request.headers } : undefined);
  if (!obj) return new Response("Not found", { status: 404 });

  const headers = new Headers();
  obj.writeHttpMetadata(headers);
  headers.set("Accept-Ranges", "bytes");
  headers.set("ETag", obj.httpEtag);

  if (rangeHeader && obj.range && "offset" in obj.range) {
    const start = obj.range.offset ?? 0, len = obj.range.length ?? obj.size - start;
    headers.set("Content-Range", `bytes ${start}-${start + len - 1}/${obj.size}`);
    headers.set("Content-Length", String(len));
    return new Response(obj.body, { status: 206, headers });
  }
  headers.set("Content-Length", String(obj.size));
  return new Response(obj.body, { status: 200, headers });
}
