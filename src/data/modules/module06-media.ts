import type { CurriculumModule } from "../types";

export const module06: CurriculumModule = {
  id: "mod-06",
  number: 6,
  title: "Image & Audio Uploads, Range Streaming & Waveforms",
  shortTitle: "Media Pipeline",
  description:
    "Accept untrusted uploads safely with magic-byte sniffing, store blobs in Cloudflare R2, stream seekable audio via HTTP 206 Range requests, and render interactive waveforms.",
  accent: "rose",
  icon: "AudioWaveform",
  lessons: [
    {
      id: "l-6-1",
      slug: "media-upload-range-streaming",
      moduleId: "mod-06",
      number: "6.1",
      title: "Upload Security, Magic Bytes & HTTP 206 Streaming",
      subtitle: "Never trust file extensions; stream audio seeking cleanly for Safari and Chrome.",
      durationMinutes: 14,
      difficulty: "Intermediate",
      relayFeatures: ["media-upload"],
      stackDimensions: ["backend"],
      sections: [
        {
          type: "prose",
          id: "magic-bytes",
          heading: "Validate File Headers, Not Just Extensions",
          paragraphs: [
            "Anyone can rename `malware.html` to `avatar.png`. Before writing uploaded bytes to Cloudflare R2 (or disk), inspect the first 12 bytes—known as magic bytes—to confirm the payload truly starts with a PNG (`89 50 4E 47`), JPEG (`FF D8 FF`), WebP/WAV (`RIFF`), or MP3 (`ID3` / `FF FB`) signature.",
            "For playback, browsers (especially iOS Safari) send `Range: bytes=0-65535` headers when scrubbing an audio player. Returning `206 Partial Content` with `Accept-Ranges: bytes` and `Content-Range` lets users jump straight to the middle of a 10-minute voice note without downloading the entire file.",
          ],
        },
        {
          type: "adaptiveCode",
          title: "Serving Seekable Audio via HTTP 206 Range Requests",
          dimension: "backend",
          variants: {
            none: {
              label: "No Framework (Workers + R2)",
              language: "typescript",
              filename: "src/server/routes/media.ts",
              code: `export function sniffMimeType(head: Uint8Array): string | null {
  if (head[0] === 0x89 && head[1] === 0x50 && head[2] === 0x4e && head[3] === 0x47) return "image/png";
  if (head[0] === 0xff && head[1] === 0xd8 && head[2] === 0xff) return "image/jpeg";
  const riff = String.fromCharCode(...head.slice(0, 4));
  const kind = String.fromCharCode(...head.slice(8, 12));
  if (riff === "RIFF" && kind === "WAVE") return "audio/wav";
  if (riff === "RIFF" && kind === "WEBP") return "image/webp";
  return null;
}

export async function serveMediaRange(request: Request, env: Env, key: string): Promise<Response> {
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
    headers.set("Content-Range", \`bytes \${start}-\${start + len - 1}/\${obj.size}\`);
    headers.set("Content-Length", String(len));
    return new Response(obj.body, { status: 206, headers });
  }
  return new Response(obj.body, { status: 200, headers });
}`,
            },
            express: {
              label: "Express 5 (Local Filesystem)",
              language: "typescript",
              filename: "src/server/routes/media.express.ts",
              code: `import fs from "node:fs";
import path from "node:path";
import { Router } from "express";

export const mediaRouter = Router();

mediaRouter.get("/media/:key", (req, res) => {
  const safeKey = path.basename(req.params.key); // prevent ../ traversal
  const filePath = path.join(process.cwd(), "uploads", safeKey);
  if (!fs.existsSync(filePath)) {
    res.status(404).send("Not found");
    return;
  }

  const stat = fs.statSync(filePath);
  const range = req.headers.range;
  res.setHeader("Accept-Ranges", "bytes");

  if (!range) {
    res.setHeader("Content-Length", stat.size);
    fs.createReadStream(filePath).pipe(res);
    return;
  }

  const [startStr, endStr] = range.replace(/bytes=/, "").split("-");
  const start = parseInt(startStr, 10);
  const end = endStr ? parseInt(endStr, 10) : stat.size - 1;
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
      subtitle: "Extract amplitude peaks with the Web Audio API and build a scrubbable player.",
      durationMinutes: 14,
      difficulty: "Intermediate",
      relayFeatures: ["media-upload", "group-search"],
      stackDimensions: [],
      embeddedLab: "media-waveform",
      sections: [
        {
          type: "prose",
          id: "waveform-extraction",
          heading: "Extracting 48 Normalized Amplitude Peaks",
          paragraphs: [
            "Rather than decoding an entire audio buffer every time a group chat scrolls into view, decode it once during upload with `AudioContext.decodeAudioData()`, bucket the samples into 48 peak bars normalized from `0.14` to `1.0`, and store that tiny JSON array alongside the `attachments` row.",
            "Try uploading an image or audio file—or synthesizing a real playable voice memo—inside the interactive Media & Waveform Lab below!",
          ],
        },
        {
          type: "code",
          title: "Web Audio API Peak Extractor",
          filename: "src/client/waveform.ts",
          language: "typescript",
          code: `export async function computeWaveformPeaks(file: Blob, barCount = 48): Promise<number[]> {
  const ctx = new AudioContext();
  try {
    const buffer = await ctx.decodeAudioData(await file.arrayBuffer());
    const channel = buffer.getChannelData(0);
    const bucket = Math.max(1, Math.floor(channel.length / barCount));
    const peaks: number[] = [];
    let maxPeak = 0.001;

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
    return peaks.map((p) => Number(Math.max(0.14, p / maxPeak).toFixed(3)));
  } finally {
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
