import { useRef, useState } from "react";
import { FileAudio, Pause, Play } from "lucide-react";
import { formatDuration } from "@/lib/audioSynth";
import type { RelayAttachment } from "./relayData";

export function AudioMessagePlayer({ attachment }: { attachment: RelayAttachment }) {
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const [playing, setPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [speed, setSpeed] = useState<1 | 1.5 | 2>(1);
  const [showTranscript, setShowTranscript] = useState(false);

  const duration = attachment.durationSec ?? 4.2;
  const peaks =
    attachment.peaks && attachment.peaks.length > 0
      ? attachment.peaks
      : Array.from({ length: 36 }, (_, i) => 0.25 + ((i * 17) % 65) / 100);
  const progressRatio = duration > 0 ? currentTime / duration : 0;

  const togglePlay = () => {
    const el = audioRef.current;
    if (!el) return;
    if (playing) {
      el.pause();
      setPlaying(false);
    } else {
      el.playbackRate = speed;
      void el.play();
      setPlaying(true);
    }
  };

  const cycleSpeed = () => {
    const next: 1 | 1.5 | 2 = speed === 1 ? 1.5 : speed === 1.5 ? 2 : 1;
    setSpeed(next);
    if (audioRef.current) audioRef.current.playbackRate = next;
  };

  const seek = (ratio: number) => {
    const el = audioRef.current;
    const t = Math.max(0, Math.min(1, ratio)) * duration;
    setCurrentTime(t);
    if (el) el.currentTime = t;
  };

  return (
    <div className="rounded-xl border border-border bg-background/85 p-2.5 space-y-2 max-w-[340px]">
      <audio
        ref={audioRef}
        src={attachment.url}
        onTimeUpdate={(e) => setCurrentTime(e.currentTarget.currentTime)}
        onEnded={() => {
          setPlaying(false);
          setCurrentTime(0);
        }}
      />
      <div className="flex items-center gap-2.5">
        <button
          type="button"
          onClick={togglePlay}
          aria-label={playing ? "Pause audio" : "Play audio"}
          className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-primary text-primary-foreground shadow-xs hover:bg-primary/90 cursor-pointer"
        >
          {playing ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5 ml-0.5" />}
        </button>

        <div className="flex-1 min-w-0 space-y-1">
          <div className="flex h-7 items-end gap-[2px]">
            {peaks.map((peak, i) => {
              const active = (i + 1) / peaks.length <= progressRatio;
              return (
                <button
                  key={i}
                  type="button"
                  onClick={() => seek(i / Math.max(peaks.length - 1, 1))}
                  className={`flex-1 rounded-full transition-colors cursor-pointer ${
                    active ? "bg-primary" : "bg-muted-foreground/30 hover:bg-muted-foreground/60"
                  }`}
                  style={{ height: `${Math.round(peak * 100)}%` }}
                  aria-label="Seek audio"
                />
              );
            })}
          </div>
          <div className="flex items-center justify-between text-[10px] font-mono text-muted-foreground">
            <span className="inline-flex items-center gap-1 truncate max-w-[140px]">
              <FileAudio className="h-2.5 w-2.5 shrink-0" />
              {attachment.filename}
            </span>
            <span>
              {formatDuration(currentTime)} / {formatDuration(duration)}
            </span>
          </div>
        </div>

        <button
          type="button"
          onClick={cycleSpeed}
          className="rounded border border-border bg-muted px-1.5 py-0.5 font-mono text-[10px] font-semibold hover:bg-accent cursor-pointer shrink-0"
        >
          {speed}×
        </button>
      </div>

      {attachment.transcript && (
        <div>
          <button
            type="button"
            onClick={() => setShowTranscript((v) => !v)}
            className="text-[10.5px] font-medium text-primary hover:underline cursor-pointer"
          >
            {showTranscript ? "Hide transcript" : "Show searchable transcript"}
          </button>
          {showTranscript && (
            <p className="mt-1 rounded-md bg-muted/60 px-2 py-1.5 text-[11px] text-muted-foreground leading-relaxed">
              {attachment.transcript}
            </p>
          )}
        </div>
      )}
    </div>
  );
}
