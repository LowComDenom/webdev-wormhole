import type { CurriculumModule } from "../types";
import waveformRaw from "../../../relay/frontend/src/lib/waveform.ts?raw";
import { codeBlock, file, prose, quiz } from "./dsl";

export const module06: CurriculumModule = {
  id: "mod-06", number: 6, title: "Image & Audio Uploads, Range Streaming & Waveforms", shortTitle: "Media Pipeline",
  description: "Validate uploads via magic bytes, store blobs in Cloudflare R2, stream seekable audio via HTTP 206 Range requests, and extract interactive Web Audio waveforms.",
  accent: "rose", icon: "AudioWaveform",
  lessons: [
    {
      id: "l-6-1", slug: "media-upload-range-streaming", moduleId: "mod-06", number: "6.1",
      title: "Upload Security, Magic Bytes & HTTP 206 Streaming",
      subtitle: "Protect Relay against spoofed uploads and path traversal while serving seekable voice notes via HTTP 206 Partial Content.",
      durationMinutes: 14, difficulty: "Intermediate",
      relayFeatures: ["media-upload"], stackDimensions: ["backend"],
      walkthrough: {
        previousRecap: "In Module 5 we built Relay's UI components, API/WebSocket client, and Vite/GPUI runners.",
        buildGoal: "Create `backend/src/server/routes/media{backendSuffix}` to verify file magic bytes on upload and serve stored media with `ETag` caching and `HTTP 206 Range` byte-slicing.",
        milestoneAfter: "Relay safely stores images and voice notes and streams seekable audio cleanly across Chrome, Firefox, and Safari.",
        createdFiles: [file("backend/src/server/routes/media{backendSuffix}", "Magic-byte MIME validation and HTTP 206 Range streaming endpoint.")],
      },
      sections: [
        prose("magic-bytes", "Magic Bytes, Path Traversal & HTTP 206 Partial Content", [
          "Never trust filename extensions (`.png`) or browser `Content-Type` headers. Inspect the first 12 **magic bytes** before persisting (`89 50 4E 47` for PNG, `FF D8 FF` for JPEG, `RIFF...WAVE`/`WEBP`). On local disk, strip directory segments with `path.basename(key)` to block **path traversal** (`../../etc/passwd`).",
          "Browsers (especially Safari) send `Range: bytes=0-65535` headers when scrubbing audio. Responding with **`206 Partial Content`**, `Accept-Ranges: bytes`, `ETag`, and `Content-Range: bytes start-end/total` (or **`416 Range Not Satisfiable`** if out of bounds) enables instant timeline seeking.",
        ]),
        {
          type: "adaptiveCode", title: "Step 1: Validate Magic Bytes & Stream HTTP 206 Audio Slices", dimension: "backend",
          variants: {
            none: {
              label: "No Framework (Workers + R2)", language: "typescript", filename: "backend/src/server/routes/media.ts",
              code: `// Inspect first 12 raw bytes to verify true file format (blocks spoofed extensions)
export function sniffMimeType(h: Uint8Array): string | null {
  if (h[0] === 0x89 && h[1] === 0x50 && h[2] === 0x4e && h[3] === 0x47) return "image/png";
  if (h[0] === 0xff && h[1] === 0xd8 && h[2] === 0xff) return "image/jpeg";
  const riff = String.fromCharCode(...h.slice(0, 4)), kind = String.fromCharCode(...h.slice(8, 12));
  return riff === "RIFF" && kind === "WAVE" ? "audio/wav" : riff === "RIFF" && kind === "WEBP" ? "image/webp" : null;
}

// Serve images or seekable audio slices directly from Cloudflare R2
export async function serveMediaRange(request: Request, env: Env, key: string): Promise<Response> {
  const rangeHeader = request.headers.get("Range");
  const obj = await env.MEDIA.get(key, rangeHeader ? { range: request.headers } : undefined);
  if (!obj) return new Response("Not found", { status: 404 });
  const headers = new Headers();
  obj.writeHttpMetadata(headers);
  headers.set("Accept-Ranges", "bytes"); headers.set("ETag", obj.httpEtag);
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
  // path.basename strips "../" segments to block directory traversal attacks
  const filePath = path.join(process.cwd(), "uploads", path.basename(req.params.key));
  if (!fs.existsSync(filePath)) { res.status(404).send("Not found"); return; }
  const { size } = fs.statSync(filePath);
  res.setHeader("Accept-Ranges", "bytes");
  const range = req.headers.range;
  if (!range) { res.setHeader("Content-Length", size); fs.createReadStream(filePath).pipe(res); return; }
  const [s, e] = range.replace(/bytes=/, "").split("-");
  const start = parseInt(s, 10), end = e ? parseInt(e, 10) : size - 1;
  if (Number.isNaN(start) || Number.isNaN(end) || start < 0 || start > end || end >= size) {
    res.status(416).set("Content-Range", \`bytes */\${size}\`).end(); return;
  }
  res.status(206).set({ "Content-Range": \`bytes \${start}-\${end}/\${size}\`, "Content-Length": String(end - start + 1) });
  fs.createReadStream(filePath, { start, end }).pipe(res);
});`,
            },
          },
        },
      ],
      quiz: [quiz("Which HTTP status code confirms the server returned a requested byte slice for audio scrubbing?", ["200 OK", "206 Partial Content", "304 Not Modified", "413 Payload Too Large"], 1, "`206 Partial Content` paired with `Content-Range: bytes start-end/total` lets audio players seek cleanly without downloading the whole asset.")],
    },
    {
      id: "l-6-2", slug: "waveform-player-voice-notes", moduleId: "mod-06", number: "6.2",
      title: "Client Waveforms, Image Previews & Voice Notes",
      subtitle: "Decode PCM audio samples with the Web Audio API, extract 48 normalized waveform peaks, and manage optimistic blob previews cleanly.",
      durationMinutes: 14, difficulty: "Intermediate",
      relayFeatures: ["media-upload", "group-search"], stackDimensions: [], embeddedLab: "media-waveform",
      walkthrough: {
        previousRecap: "In Lesson 6.1 we built the backend magic-byte validator and HTTP 206 streaming endpoint.",
        buildGoal: "Create `frontend/src/lib/waveform.ts` to decode voice memos via Web Audio API and bucket PCM samples into 48 normalized waveform bars.",
        milestoneAfter: "Relay renders instant image previews and scrubbable audio waveforms—next, Module 7 styles Relay with Tailwind v4 and motion.",
        createdFiles: [file("frontend/src/lib/waveform.ts", "Web Audio API decoder that extracts 48 normalized waveform amplitude peaks.")],
      },
      sections: [
        prose("waveform-extraction", "Object URLs, PCM Audio Samples & Peak Bucketing", [
          "`URL.createObjectURL(file)` gives instant optimistic previews before upload finishes—call `URL.revokeObjectURL(url)` once the server URL replaces it so memory does not leak.",
          "Decode audio *once* on upload with **`AudioContext.decodeAudioData()`** into a `Float32Array` of PCM samples (`-1.0..+1.0`), split into 48 buckets, and save those 48 floats in SQLite so chat waveforms render instantaneously without downloading audio until clicked.",
        ]),
        codeBlock("Step 1: Extract 48 Normalized Waveform Peaks in the Browser", "frontend/src/lib/waveform.ts", "typescript", waveformRaw.trim()),
      ],
      quiz: [quiz("Why precompute 48 waveform peak numbers on upload instead of decoding audio on every render?", ["Browsers only allow one AudioContext per website", "Storing ~48 floats lets threads render crisp waveforms instantly without downloading every audio file", "WAV files do not contain amplitude information", "CSS flexbox cannot style `<audio>` tags"], 1, "Precomputed peaks keep chat scrolling fast and bandwidth low—audio bytes load only when the user clicks Play.")],
    },
  ],
};
