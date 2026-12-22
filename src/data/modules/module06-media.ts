import type { CurriculumModule } from "../types";
import waveformRaw from "../../../relay/frontend/src/lib/waveform.ts?raw";
import gpuiWaveformRaw from "../../../relay/gpui/src/waveform.rs?raw";
import { WEB_FRONTENDS, codeBlock, file, prose, quiz } from "./dsl";

export const module06: CurriculumModule = {
  id: "mod-06", number: 6, title: "Image & Audio Uploads, Range Streaming & Waveforms", shortTitle: "Media Pipeline",
  description: "Validate uploads via magic bytes, store blobs securely, stream seekable audio via HTTP 206 Range requests, and extract interactive waveforms.",
  accent: "rose", icon: "AudioWaveform",
  lessons: [
    {
      id: "l-6-1", slug: "media-upload-range-streaming", moduleId: "mod-06", number: "6.1",
      title: "Upload Security, Magic Bytes & HTTP 206 Streaming",
      subtitle: "Protect Relay against spoofed uploads while serving seekable voice notes via HTTP 206 Partial Content.",
      durationMinutes: 14, difficulty: "Intermediate",
      relayFeatures: ["media-upload"], stackDimensions: ["backend"],
      walkthrough: {
        previousRecap: "In Module 5 we built Relay's UI components, API/WebSocket client, and local dev runner.",
        buildGoal: "Create `backend/src/server/routes/media{backendSuffix}` to verify file magic bytes on upload and serve stored media with `ETag` caching and `HTTP 206 Range` byte-slicing.",
        milestoneAfter: "Relay safely stores images and voice notes and streams seekable audio cleanly across clients.",
        createdFiles: [file("backend/src/server/routes/media{backendSuffix}", "Magic-byte MIME validation and HTTP 206 Range streaming endpoint.")],
      },
      sections: [
        prose("magic-bytes", "MIME Types, Magic Bytes, Profile Avatars & HTTP 206 Streaming", [
          "A **MIME type** (like `image/png` or `audio/wav`) tells browsers how to interpret raw file bytes—but never trust filename extensions or client-supplied `Content-Type` headers. Inspect the first 12 **magic bytes** (the fixed binary signature at the start of a file: `89 50 4E 47` for PNG, `FF D8 FF` for JPEG, `RIFF...WAVE`/`WEBP`) before saving anything.",
          "Relay reuses this exact magic-byte sniffer for **editable profile pictures** (`POST /api/profile/avatar`), tightening the cap to **2 MB**, requiring `detected.kind === 'image'` (rejecting spoofed files or audio with `415`), and deleting the user's previous avatar blob on replacement or `DELETE /api/profile/avatar` so storage never leaks.",
          "Audio players (especially Safari) send `Range: bytes=0-65535` headers when scrubbing voice notes. Responding with **`206 Partial Content`**, `Accept-Ranges: bytes`, **`ETag`** (a cache fingerprint letting browsers skip re-downloading unchanged files), and `Content-Range: bytes start-end/total` (or **`416 Range Not Satisfiable`** if out of bounds) enables instant timeline seeking.",
        ]),
        prose("media-storage-r2", "Edge Blob Streaming with Cloudflare R2", [
          "On the **No Framework (Workers + R2)** path, pass `request.headers` straight into `env.MEDIA.get(key, { range: request.headers })`. R2 slices the requested byte range natively at the edge with zero egress fees and supplies `obj.httpEtag` for conditional caching.",
        ], undefined, { backend: ["none"] }),
        prose("media-storage-express", "Local Filesystem Security & Byte-Range Streams in Express 5", [
          "On the **Express 5** local-disk path, always strip directory segments with **`path.basename(req.params.key)`** before joining with `uploads/` to block **path traversal** (`../../etc/passwd`), validate range bounds before returning `416`, and stream only `{ start, end }` via `fs.createReadStream`.",
        ], undefined, { backend: ["express"] }),
        {
          type: "adaptiveCode", title: "Step 1: Validate Magic Bytes & Stream HTTP 206 Audio Slices", dimension: "backend",
          variants: {
            none: {
              label: "No Framework (Workers + R2)", language: "typescript", filename: "backend/src/server/routes/media.ts",
              code: `// 1) Inspect the first 12 raw header bytes ("magic bytes") so renamed malware cannot masquerade as PNG/WAV
export function sniffMimeType(h: Uint8Array): { mime: string; kind: "image" | "audio" } | null {
  if (h[0] === 0x89 && h[1] === 0x50 && h[2] === 0x4e && h[3] === 0x47) return { mime: "image/png", kind: "image" };
  if (h[0] === 0xff && h[1] === 0xd8 && h[2] === 0xff) return { mime: "image/jpeg", kind: "image" };
  const riff = String.fromCharCode(...h.slice(0, 4)), sub = String.fromCharCode(...h.slice(8, 12));
  // RIFF containers identify WAV audio vs WebP images at bytes 8..11
  return riff === "RIFF" && sub === "WAVE" ? { mime: "audio/wav", kind: "audio" }
    : riff === "RIFF" && sub === "WEBP" ? { mime: "image/webp", kind: "image" } : null;
}

// 2) Enforce 2 MB cap + image-only magic bytes for POST /api/profile/avatar and prune old R2 blobs
export async function handleAvatarUpload(request: Request, env: Env, userId: string): Promise<Response> {
  const file = (await request.formData()).get("file");
  if (!(file instanceof File) || file.size <= 0 || file.size > 2 * 1024 * 1024) return Response.json({ error: "Avatar must be <= 2 MB" }, { status: 413 });
  const detected = sniffMimeType(new Uint8Array(await file.slice(0, 12).arrayBuffer()));
  if (!detected || detected.kind !== "image") return Response.json({ error: "PNG, JPEG, or WebP required" }, { status: 415 });
  const key = \`avatars/\${userId}/\${crypto.randomUUID()}-\${file.name.replace(/[^a-zA-Z0-9._-]/g, "_")}\`;
  await env.MEDIA.put(key, await file.arrayBuffer(), { httpMetadata: { contentType: detected.mime, cacheControl: "public, max-age=31536000, immutable" } });
  return Response.json({ ok: true, avatarUrl: \`/api/media/\${encodeURIComponent(key)}\` });
}

// 3) Serve avatars, images, or seekable HTTP 206 audio slices directly from Cloudflare R2 with zero egress fees
export async function serveMediaRange(request: Request, env: Env, key: string): Promise<Response> {
  const rangeHeader = request.headers.get("Range");
  // Pass the incoming Range header directly to R2 so Cloudflare slices only the requested bytes
  const obj = await env.MEDIA.get(key, rangeHeader ? { range: request.headers } : undefined);
  if (!obj) return new Response("Not found", { status: 404 });

  // Copy stored Content-Type / Cache-Control and advertise byte-range seeking + ETag caching
  const headers = new Headers();
  obj.writeHttpMetadata(headers);
  headers.set("Accept-Ranges", "bytes");
  headers.set("ETag", obj.httpEtag);

  // If the client requested a byte slice (e.g. Safari audio scrubbing), respond with 206 Partial Content
  if (rangeHeader && obj.range && "offset" in obj.range) {
    const start = obj.range.offset ?? 0, len = obj.range.length ?? obj.size - start;
    headers.set("Content-Range", \`bytes \${start}-\${start + len - 1}/\${obj.size}\`);
    headers.set("Content-Length", String(len));
    return new Response(obj.body, { status: 206, headers });
  }
  return new Response(obj.body, { status: 200, headers });
}`,
            },
            express: {
              label: "Express 5 (Local Filesystem)", language: "typescript", filename: "backend/src/server/routes/media.express.ts",
              code: `import fs from "node:fs";
import path from "node:path";
import { Router } from "express";
export const mediaRouter = Router();

mediaRouter.get("/media/:key", (req, res) => {
  // 1) path.basename() strips any "../" segments to defeat directory traversal attacks
  const filePath = path.join(process.cwd(), "uploads", path.basename(req.params.key));
  if (!fs.existsSync(filePath)) { res.status(404).send("Not found"); return; }

  // 2) Advertise byte-range support; stream full file if the client did not send a Range header
  const { size } = fs.statSync(filePath);
  res.setHeader("Accept-Ranges", "bytes");
  const range = req.headers.range;
  if (!range) {
    res.setHeader("Content-Length", size);
    fs.createReadStream(filePath).pipe(res);
    return;
  }

  // 3) Parse "bytes=start-end" and reject out-of-bounds slices with 416 Range Not Satisfiable
  const [s, e] = range.replace(/bytes=/, "").split("-");
  const start = parseInt(s, 10), end = e ? parseInt(e, 10) : size - 1;
  if (Number.isNaN(start) || Number.isNaN(end) || start < 0 || start > end || end >= size) {
    res.status(416).set("Content-Range", \`bytes */\${size}\`).end();
    return;
  }

  // 4) Return 206 Partial Content and pipe ONLY the requested byte slice from disk
  res.status(206).set({ "Content-Range": \`bytes \${start}-\${end}/\${size}\`, "Content-Length": String(end - start + 1) });
  fs.createReadStream(filePath, { start, end }).pipe(res);
});`,
            },
          },
        },
      ],
      quiz: [
        quiz("Which HTTP status code confirms the server returned a requested byte slice for audio scrubbing?", ["200 OK", "206 Partial Content", "304 Not Modified", "413 Payload Too Large"], 1, "`206 Partial Content` paired with `Content-Range: bytes start-end/total` lets audio players seek cleanly without downloading the whole asset."),
        quiz("Why inspect the first 12 **magic bytes** of an uploaded file instead of trusting its `.png` filename or client `Content-Type` header?", ["Because browsers strip filename extensions", "Attackers can rename arbitrary scripts or invalid files to `.png` and spoof headers, whereas magic bytes verify the actual binary file format", "Magic bytes reduce file size by 50%", "Cloudflare R2 rejects filenames with dots"], 1, "Sniffing binary file signatures prevents spoofed uploads from entering storage or being served under a misleading MIME type."),
        quiz("How does `POST /api/profile/avatar` protect storage and security differently from general chat attachments?", ["It skips authentication checks", "It enforces a stricter 2 MB cap, requires `detected.kind === 'image'` (rejecting audio/spoofed files with `415`), and deletes the user's previous R2 avatar blob on replacement", "It stores raw images inside SQLite `TEXT` columns", "It allows any file extension without checking bytes"], 1, "Dedicated avatar rules enforce image-only magic bytes, tighten size limits, and prune superseded avatars so object storage never leaks."),
      ],
    },
    {
      id: "l-6-2", slug: "waveform-player-voice-notes", moduleId: "mod-06", number: "6.2",
      title: "Client Waveforms, Image Previews & Voice Notes",
      subtitle: "Decode PCM audio samples into 48 normalized waveform peaks for instant, zero-bandwidth voice-note rendering.",
      durationMinutes: 14, difficulty: "Intermediate",
      relayFeatures: ["media-upload", "group-search"], stackDimensions: ["frontend"], embeddedLab: "media-waveform",
      walkthrough: {
        previousRecap: "In Lesson 6.1 we built the backend magic-byte validator and HTTP 206 streaming endpoint.",
        buildGoal: "Create `frontend/src/lib/waveform.ts` to bucket PCM audio samples into 48 normalized waveform bars.",
        milestoneAfter: "Relay renders instant image previews and scrubbable audio waveforms—next, Module 7 polishes Relay's visual design system.",
        createdFiles: [file("frontend/src/lib/waveform.ts", "Extracts 48 normalized waveform amplitude peaks from PCM audio samples.")],
      },
      sections: [
        prose("waveform-extraction-web", "Object URLs, Web Audio PCM Samples & Peak Bucketing", [
          "`URL.createObjectURL(file)` gives instant optimistic previews before upload finishes—call `URL.revokeObjectURL(url)` once the server URL replaces it so memory does not leak.",
          "Raw uncompressed audio is stored as **PCM (Pulse-Code Modulation)**—a long array of numeric amplitude samples between `-1.0` and `+1.0`. The browser's **Web Audio API** (`AudioContext.decodeAudioData()`) decodes an uploaded voice note *once* into a `Float32Array` of PCM samples, splits it into 48 buckets, and saves those 48 floats in the database so chat waveforms render instantaneously without downloading audio until clicked.",
        ], undefined, { frontend: WEB_FRONTENDS }),
        prose("waveform-extraction-gpui", "Bucketing PCM Audio Samples into Waveform Peaks in Rust", [
          "Raw uncompressed audio is represented as **PCM (Pulse-Code Modulation)**—a sequence of numeric amplitude samples (`f32` values from `-1.0` to `+1.0`). Mirroring Relay's backend schema, `gpui/src/waveform.rs` folds raw `f32` PCM slices into 48 peak buckets and normalizes every bar against the global maximum (`max(0.14)` floor) so voice-note bubbles render crisp GPUI rectangles before any audio stream begins.",
        ], undefined, { frontend: ["gpui"] }),
        codeBlock("Step 1: Extract 48 Normalized Waveform Peaks in the Browser", "frontend/src/lib/waveform.ts", "typescript", waveformRaw.trim(), undefined, { frontend: WEB_FRONTENDS }),
        codeBlock("Step 1: Compute 48 Normalized Waveform Peaks in Rust", "gpui/src/waveform.rs", "rust", gpuiWaveformRaw.trim(), undefined, { frontend: ["gpui"] }),
      ],
      quiz: [
        quiz("Why precompute 48 waveform peak numbers on upload instead of decoding audio on every render?", ["Audio decoders only allow one clip per session", "Storing ~48 floats lets threads render crisp waveforms instantly without downloading every audio file", "WAV files do not contain amplitude information", "Layouts cannot render more than 48 bars"], 1, "Precomputed peaks keep chat scrolling fast and bandwidth low—audio bytes load only when the user clicks Play."),
        quiz("What is **PCM (Pulse-Code Modulation)** in decoded audio?", ["A CSS animation curve for scrubbing bars", "Raw uncompressed audio represented as an array of numeric amplitude samples between `-1.0` and `+1.0`", "A database index for searching transcripts", "An HTTP header for caching images"], 1, "Bucketing PCM sample amplitudes into 48 normalized peaks gives an accurate visual representation of any voice note."),
        quiz("Why should you normalize waveform bars with a minimum floor (e.g., `0.14`) and clean up temporary `URL.createObjectURL()` previews once replaced?", ["Silent recordings stay visibly legible instead of vanishing to 0px, and revoking blob URLs frees browser memory cleanly", "Browsers throw syntax errors on values below `0.14`", "It compresses WAV audio into MP3 automatically", "It disables audio scrubbing"], 0, "A visual amplitude floor keeps quiet clips readable while revoking temporary object URLs prevents memory leaks over long chat sessions."),
      ],
    },
  ],
};
