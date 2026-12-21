import { useEffect, useRef, useState } from "react";
import { AudioWaveform, Pause, Play, Upload, Volume2 } from "lucide-react";
import { createAudioBlobUrl, extractWaveformFromBlob, formatDuration } from "@/lib/audioSynth";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";

export function MediaWaveformLab() {
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const [url, setUrl] = useState<string>("");
  const [filename, setFilename] = useState("hibernation-notes.wav");
  const [peaks, setPeaks] = useState<number[]>([]);
  const [duration, setDuration] = useState(4.2);
  const [byteSize, setByteSize] = useState(0);
  const [magicHex, setMagicHex] = useState("52 49 46 46 ... 57 41 56 45 (RIFF/WAVE)");
  const [detectedMime, setDetectedMime] = useState<string | null>("audio/wav");
  const [previewImageUrl, setPreviewImageUrl] = useState<string | null>(null);
  const [playing, setPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [rangePercent, setRangePercent] = useState(35);

  const loadSynth = (seed: number, name: string) => {
    const synth = createAudioBlobUrl(seed, 4.2);
    setUrl(synth.url);
    setPreviewImageUrl(null);
    setFilename(name);
    setPeaks(synth.peaks);
    setDuration(synth.durationSec);
    setByteSize(synth.byteSize);
    setMagicHex("52 49 46 46 ... 57 41 56 45 (RIFF/WAVE)");
    setDetectedMime("audio/wav");
    setPlaying(false);
    setCurrentTime(0);
  };

  useEffect(() => {
    loadSynth(3, "hibernation-notes.wav");
  }, []);

  const sniffMagic = (head: Uint8Array): string | null => {
    if (head[0] === 0x89 && head[1] === 0x50 && head[2] === 0x4e && head[3] === 0x47) return "image/png";
    if (head[0] === 0xff && head[1] === 0xd8 && head[2] === 0xff) return "image/jpeg";
    const riff = String.fromCharCode(...head.slice(0, 4));
    const kind = String.fromCharCode(...head.slice(8, 12));
    if (riff === "RIFF" && kind === "WAVE") return "audio/wav";
    if (riff === "RIFF" && kind === "WEBP") return "image/webp";
    if (String.fromCharCode(...head.slice(0, 3)) === "ID3" || (head[0] === 0xff && (head[1] & 0xe0) === 0xe0)) return "audio/mpeg";
    if (String.fromCharCode(...head.slice(0, 4)) === "OggS") return "audio/ogg";
    return null;
  };

  const handleFileUpload = async (file: File) => {
    const head = new Uint8Array(await file.slice(0, 12).arrayBuffer());
    const hex = Array.from(head)
      .map((b) => b.toString(16).padStart(2, "0").toUpperCase())
      .join(" ");
    const sniffed = sniffMagic(head);
    setMagicHex(hex);
    setDetectedMime(sniffed);
    setFilename(file.name);
    setByteSize(file.size);
    const objUrl = URL.createObjectURL(file);
    setPlaying(false);
    setCurrentTime(0);
    if (file.type.startsWith("image/") || sniffed?.startsWith("image/")) {
      setPreviewImageUrl(objUrl);
      return;
    }
    setPreviewImageUrl(null);
    setUrl(objUrl);
    if (file.type.startsWith("audio/") || sniffed?.startsWith("audio/")) {
      try {
        const extracted = await extractWaveformFromBlob(file, 48);
        setPeaks(extracted.peaks);
        setDuration(extracted.durationSec);
      } catch {
        // fallback if codec cannot decode in current browser
      }
    }
  };

  const togglePlay = () => {
    const el = audioRef.current;
    if (!el) return;
    if (playing) {
      el.pause();
      setPlaying(false);
    } else {
      void el.play();
      setPlaying(true);
    }
  };

  const seekRatio = (ratio: number) => {
    const el = audioRef.current;
    const clamped = Math.max(0, Math.min(1, ratio));
    setRangePercent(Math.round(clamped * 100));
    setCurrentTime(clamped * duration);
    if (el && duration > 0) el.currentTime = clamped * duration;
  };

  const byteStart = Math.floor((byteSize * rangePercent) / 100);
  const byteEnd = Math.min(Math.max(byteStart + 65535, byteStart), Math.max(byteSize - 1, 0));

  return (
    <div className="rounded-xl border border-border bg-card overflow-hidden">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border bg-muted/50 px-4 py-3">
        <div className="flex items-center gap-2">
          <AudioWaveform className="h-4 w-4 text-rose-500" />
          <span className="text-sm font-semibold">Waveform, Magic Bytes & HTTP 206 Range Lab</span>
        </div>
        <div className="flex gap-2">
          <Button size="sm" variant="outline" onClick={() => loadSynth(Math.floor(Math.random() * 9) + 1, "voice-memo-demo.wav")} className="h-7 text-xs">
            <Volume2 className="h-3.5 w-3.5" />
            New Voice Note
          </Button>
          <label className="inline-flex h-7 items-center gap-1.5 rounded-md border border-input bg-background px-2.5 text-xs font-medium hover:bg-accent cursor-pointer">
            <Upload className="h-3.5 w-3.5" />
            Upload Audio/Image
            <input
              type="file"
              accept="audio/*,image/*"
              className="hidden"
              onChange={(e) => {
                const file = e.target.files?.[0];
                if (file) void handleFileUpload(file);
              }}
            />
          </label>
        </div>
      </div>

      <div className="p-4 space-y-4">
        <audio
          ref={audioRef}
          src={url}
          onTimeUpdate={(e) => {
            const t = e.currentTarget.currentTime;
            setCurrentTime(t);
            if (duration > 0) setRangePercent(Math.round((t / duration) * 100));
          }}
          onEnded={() => setPlaying(false)}
        />

        <div className="flex items-center gap-3 rounded-xl border border-border bg-background p-3.5">
          <Button size="icon" onClick={togglePlay} aria-label={playing ? "Pause" : "Play"}>
            {playing ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4 ml-0.5" />}
          </Button>
          <div className="flex-1 min-w-0 space-y-1.5">
            <div className="flex items-center justify-between text-xs">
              <span className="font-mono font-medium truncate">{filename}</span>
              <span className="font-mono text-muted-foreground shrink-0 ml-2">
                {formatDuration(currentTime)} / {formatDuration(duration)}
              </span>
            </div>
            <div className="flex h-11 items-end gap-[3px]">
              {peaks.map((peak, i) => {
                const pct = ((i + 1) / Math.max(peaks.length, 1)) * 100;
                const active = pct <= rangePercent;
                return (
                  <button
                    key={i}
                    type="button"
                    onClick={() => seekRatio(i / Math.max(peaks.length - 1, 1))}
                    aria-label={`Seek to ${Math.round(pct)}%`}
                    className={`flex-1 rounded-full transition-all cursor-pointer ${
                      active ? "bg-indigo-500" : "bg-muted-foreground/30 hover:bg-muted-foreground/60"
                    }`}
                    style={{ height: `${Math.round(peak * 100)}%` }}
                  />
                );
              })}
            </div>
          </div>
        </div>

        {previewImageUrl && (
          <div className="rounded-xl border border-border bg-background p-3 flex items-center gap-3">
            <img src={previewImageUrl} alt={filename} className="h-20 w-20 rounded-lg object-cover border border-border" />
            <div className="text-xs space-y-1">
              <p className="font-mono font-semibold">{filename}</p>
              <p className="text-muted-foreground">Image preview rendered via optimistic Object URL.</p>
            </div>
          </div>
        )}

        <div className="grid gap-3 md:grid-cols-2 text-xs">
          <div className="min-w-0 rounded-lg border border-border bg-muted/40 p-3 space-y-1">
            <div className="flex flex-wrap items-center justify-between gap-1.5">
              <span className="font-semibold">Magic-Byte File Signature</span>
              <Badge variant={detectedMime ? "emerald" : "rose"}>
                {detectedMime ?? "Unrecognized / Rejected"}
              </Badge>
            </div>
            <code className="block font-mono text-[11px] text-cyan-600 dark:text-cyan-300 break-all">
              {magicHex}
            </code>
            <p className="text-muted-foreground">Size: {byteSize.toLocaleString()} bytes</p>
          </div>
          <div className="min-w-0 rounded-lg border border-border bg-muted/40 p-3 space-y-1">
            <div className="flex flex-wrap items-center justify-between gap-1.5">
              <span className="font-semibold">Simulated HTTP Range Request</span>
              <Badge variant="indigo">206 Partial Content</Badge>
            </div>
            <code className="block font-mono text-[11px] text-amber-600 dark:text-amber-300 break-all">
              Range: bytes={byteStart}-{byteEnd}
            </code>
            <code className="block font-mono text-[11px] text-muted-foreground break-all">
              Content-Range: bytes {byteStart}-{byteEnd}/{byteSize}
            </code>
          </div>
        </div>
      </div>
    </div>
  );
}
