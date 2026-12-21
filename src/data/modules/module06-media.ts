import type { CurriculumModule } from "../types";

export const module06: CurriculumModule = {
  id: "mod-06",
  number: 6,
  title: "Image & Audio Uploads, Range Streaming & Waveforms",
  shortTitle: "Media Pipeline",
  description:
    "Add rich image and voice-note attachments to Relay: validate uploads via magic bytes, store blobs in Cloudflare R2, stream seekable audio via HTTP 206 Range requests, and extract interactive Web Audio waveforms.",
  accent: "rose",
  icon: "AudioWaveform",
  lessons: [
    {
      id: "l-6-1",
      slug: "media-upload-range-streaming",
      moduleId: "mod-06",
      number: "6.1",
      title: "Upload Security, Magic Bytes & HTTP 206 Streaming",
      subtitle:
        "Protect Relay against spoofed uploads and path traversal while serving seekable voice notes via HTTP 206 Partial Content.",
      durationMinutes: 15,
      difficulty: "Intermediate",
      relayFeatures: ["media-upload"],
      stackDimensions: ["backend"],
      walkthrough: {
        previousRecap:
          "In Module 5 we built Relay's chat thread, profile editor, and stats UI components.",
        buildGoal:
          "Create `backend/src/server/routes/media{backendSuffix}` to verify file magic bytes on upload and serve stored images/audio with `ETag` caching and `HTTP 206 Range` byte-slicing.",
        milestoneAfter:
          "Relay safely stores uploaded images and voice notes and streams seekable audio smoothly in Chrome, Firefox, and Safari.",
        createdFiles: [
          { path: "backend/src/server/routes/media{backendSuffix}", note: "Magic-byte MIME validation and HTTP 206 Range streaming endpoint." },
        ],
      },
      sections: [
        {
          type: "prose",
          id: "magic-bytes",
          heading: "Magic Bytes, Path Traversal & HTTP 206 Partial Content",
          paragraphs: [
            "Never trust a filename extension (`.png`) or browser-supplied `Content-Type` header—anyone can rename `evil.html` to `avatar.png`. Before writing uploaded bytes to Cloudflare R2 (or local disk), read the first 12 bytes—called **magic bytes**—to verify the true file format signature (`89 50 4E 47` for PNG, `FF D8 FF` for JPEG, `RIFF...WAVE` for WAV, `RIFF...WEBP` for WebP).",
            "When storing files on local disk (Express path), always strip directory segments with `path.basename(key)` to stop **path traversal attacks** (`GET /media/../../etc/passwd`).",
            "For audio playback, browsers (especially Safari) send `Range: bytes=0-65535` headers when scrubbing a player timeline. Responding with **`206 Partial Content`**, `Accept-Ranges: bytes`, `ETag` (for caching), and `Content-Range: bytes start-end/total` lets users scrub straight into the middle of a long voice note without downloading the entire file first.",
          ],
        },
        {
          type: "adaptiveCode",
          title: "Step 1: Validate Magic Bytes & Stream HTTP 206 Audio Slices",
          dimension: "backend",
          variants: {
            none: {
              label: "No Framework (Workers + R2)",
              language: "typescript",
              filename: "backend/src/server/routes/media.ts",
              code: `// Inspect the first 12 raw bytes of an upload to verify its true MIME type
export function sniffMimeType(head: Uint8Array): string | null {
  // PNG files always begin with hex bytes 89 50 4E 47 ("\x89PNG")
  if (head[0] === 0x89 && head[1] === 0x50 && head[2] === 0x4e && head[3] === 0x47) return "image/png";
  // JPEG files always begin with FF D8 FF
  if (head[0] === 0xff && head[1] === 0xd8 && head[2] === 0xff) return "image/jpeg";
  // RIFF containers identify their sub-format in bytes 8..11 ("WAVE" or "WEBP")
  const riff = String.fromCharCode(...head.slice(0, 4));
  const kind = String.fromCharCode(...head.slice(8, 12));
  if (riff === "RIFF" && kind === "WAVE") return "audio/wav";
  if (riff === "RIFF" && kind === "WEBP") return "image/webp";
  return null; // Reject unrecognized or spoofed file uploads
}

// Serve an image or seekable audio clip directly from Cloudflare R2 object storage
export async function serveMediaRange(request: Request, env: Env, key: string): Promise<Response> {
  const rangeHeader = request.headers.get("Range");
  // R2 natively understands HTTP Range headers and streams only the requested slice
  const obj = await env.MEDIA.get(key, rangeHeader ? { range: request.headers } : undefined);
  if (!obj) return new Response("Not found", { status: 404 });

  const headers = new Headers();
  obj.writeHttpMetadata(headers);        // Copies stored Content-Type and Cache-Control
  headers.set("Accept-Ranges", "bytes"); // Advertises seek support to browsers
  headers.set("ETag", obj.httpEtag);     // Enables browser cache revalidation

  // When a Range slice was requested, reply with 206 Partial Content + Content-Range
  if (rangeHeader && obj.range && "offset" in obj.range) {
    const start = obj.range.offset ?? 0;
    const len = obj.range.length ?? obj.size - start;
    headers.set("Content-Range", \`bytes \${start}-\${start + len - 1}/\${obj.size}\`);
    headers.set("Content-Length", String(len));
    return new Response(obj.body, { status: 206, headers });
  }

  // Otherwise stream the full object with 200 OK
  return new Response(obj.body, { status: 200, headers });
}`,
            },
            express: {
              label: "Express 5 (Local Filesystem)",
              language: "typescript",
              filename: "backend/src/server/routes/media.express.ts",
              code: `import fs from "node:fs";
import path from "node:path";
import { Router } from "express";

export const mediaRouter = Router();

// Streams local uploads/ files with full HTTP 206 byte-range support
mediaRouter.get("/media/:key", (req, res) => {
  // path.basename strips any "../" segments to block directory traversal attacks
  const safeKey = path.basename(req.params.key);
  const filePath = path.join(process.cwd(), "uploads", safeKey);
  if (!fs.existsSync(filePath)) {
    res.status(404).send("Not found");
    return;
  }

  const stat = fs.statSync(filePath);
  const range = req.headers.range;
  res.setHeader("Accept-Ranges", "bytes");

  // No Range header -> stream the entire file without loading it into RAM
  if (!range) {
    res.setHeader("Content-Length", stat.size);
    fs.createReadStream(filePath).pipe(res);
    return;
  }

  // Parse "bytes=start-end" and validate bounds per HTTP RFC 9110
  const [startStr, endStr] = range.replace(/bytes=/, "").split("-");
  const start = parseInt(startStr, 10);
  const end = endStr ? parseInt(endStr, 10) : stat.size - 1;
  if (Number.isNaN(start) || Number.isNaN(end) || start < 0 || start > end || end >= stat.size) {
    // 416 Range Not Satisfiable tells the player the file's real total byte size
    res.status(416).set("Content-Range", \`bytes */\${stat.size}\`).end();
    return;
  }

  res.status(206).set({
    "Content-Range": \`bytes \${start}-\${end}/\${stat.size}\`,
    "Content-Length": String(end - start + 1),
  });
  fs.createReadStream(filePath, { start, end }).pipe(res);
});`,
            },
          },
        },
      ],
      quiz: [
        {
          question: "Which HTTP status code confirms the server returned a requested byte slice for audio scrubbing?",
          options: ["200 OK", "206 Partial Content", "304 Not Modified", "413 Payload Too Large"],
          correctIndex: 1,
          explanation:
            "`206 Partial Content` paired with `Content-Range: bytes start-end/total` lets audio players seek cleanly without downloading the whole asset.",
        },
      ],
    },
    {
      id: "l-6-2",
      slug: "waveform-player-voice-notes",
      moduleId: "mod-06",
      number: "6.2",
      title: "Client Waveforms, Image Previews & Voice Notes",
      subtitle:
        "Decode PCM audio samples with the Web Audio API, extract 48 normalized waveform peaks, and manage optimistic blob previews cleanly.",
      durationMinutes: 14,
      difficulty: "Intermediate",
      relayFeatures: ["media-upload", "group-search"],
      stackDimensions: [],
      embeddedLab: "media-waveform",
      walkthrough: {
        previousRecap:
          "In Lesson 6.1 we built the backend magic-byte validator and HTTP 206 Range media streaming endpoint.",
        buildGoal:
          "Create `frontend/src/lib/waveform.ts` to decode recorded/uploaded voice memos in the browser and bucket raw PCM audio samples into 48 normalized waveform bars.",
        milestoneAfter:
          "Relay renders instant image previews and scrubbable audio waveforms—next, Module 7 polishes Relay's visual design and animations from scratch.",
        createdFiles: [
          { path: "frontend/src/lib/waveform.ts", note: "Web Audio API decoder that extracts 48 normalized waveform amplitude peaks." },
        ],
      },
      sections: [
        {
          type: "prose",
          id: "waveform-extraction",
          heading: "Object URLs, PCM Audio Samples & Peak Bucketing",
          paragraphs: [
            "When a user picks an image or records a voice memo, calling `URL.createObjectURL(file)` gives you an instant in-memory preview URL before the upload finishes—just remember to call `URL.revokeObjectURL(url)` once the server URL replaces it so browser memory does not leak.",
            "For voice notes, decoding audio on every scroll is far too slow. Instead, decode the `Blob` *once* during upload using the browser's **Web Audio API** (`AudioContext.decodeAudioData()`), which turns compressed audio into a **`Float32Array` of PCM samples** ranging from `-1.0` to `+1.0`. Splitting those samples into 48 buckets and taking each bucket's peak amplitude yields 48 tiny numbers we store right in SQLite so every chat waveform renders instantaneously!",
          ],
        },
        {
          type: "code",
          title: "Step 1: Extract 48 Normalized Waveform Peaks in the Browser",
          filename: "frontend/src/lib/waveform.ts",
          language: "typescript",
          code: `// Decodes an uploaded or recorded audio Blob once and returns 48 bar heights (0.14..1.0)
export async function computeWaveformPeaks(file: Blob, barCount = 48): Promise<number[]> {
  // AudioContext is the browser's built-in Web Audio DSP engine
  const ctx = new AudioContext();
  try {
    // 1) Read raw file bytes and decode into uncompressed floating-point PCM audio
    const buffer = await ctx.decodeAudioData(await file.arrayBuffer());
    // 2) Channel 0 is the mono/left track: a Float32Array of amplitudes in [-1.0, +1.0]
    const channel = buffer.getChannelData(0);
    // 3) Divide total samples evenly across \`barCount\` visual waveform bars
    const bucket = Math.max(1, Math.floor(channel.length / barCount));

    const peaks: number[] = [];
    let maxPeak = 0.001; // Guard against dividing by zero on silent recordings

    // 4) Find the loudest absolute amplitude inside each bucket
    for (let i = 0; i < barCount; i++) {
      let localMax = 0;
      const start = i * bucket;
      const end = Math.min(channel.length, start + bucket);
      for (let j = start; j < end; j++) {
        localMax = Math.max(localMax, Math.abs(channel[j]));
      }
      peaks.push(localMax);
      maxPeak = Math.max(maxPeak, localMax);
    }

    // 5) Normalize bars to [0.14..1.0] so quiet pauses still draw visible minimal bars
    return peaks.map((p) => Number(Math.max(0.14, p / maxPeak).toFixed(3)));
  } finally {
    // Always close AudioContext to free OS audio hardware resources
    await ctx.close();
  }
}`,
        },
      ],
      quiz: [
        {
          question: "Why precompute 48 waveform peak numbers on upload instead of decoding audio on every render?",
          options: [
            "Browsers only allow one AudioContext per website",
            "Storing ~48 floats lets threads render crisp waveforms instantly without downloading every audio file",
            "WAV files do not contain amplitude information",
            "CSS flexbox cannot style `<audio>` tags",
          ],
          correctIndex: 1,
          explanation:
            "Precomputed peaks keep chat scrolling fast and bandwidth low—audio bytes are only fetched when the user actually clicks Play.",
        },
      ],
    },
  ],
};
