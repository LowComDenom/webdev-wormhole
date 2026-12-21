export interface SynthesizedAudio { wavBytes: Uint8Array; durationSec: number; peaks: number[] }

function bucketPeaks(samples: ArrayLike<number>, scale: number, barCount = 48): number[] {
  const chunk = Math.max(1, Math.floor(samples.length / barCount));
  const raw: number[] = [];
  let maxVal = 0.001;
  for (let i = 0; i < barCount; i++) {
    let peak = 0;
    const end = Math.min(samples.length, (i + 1) * chunk);
    for (let j = i * chunk; j < end; j++) peak = Math.max(peak, Math.abs(samples[j]) / scale);
    raw.push(peak);
    maxVal = Math.max(maxVal, peak);
  }
  return raw.map((v) => Number(Math.max(0.14, Math.min(1, v / maxVal)).toFixed(3)));
}

export const computePeaksFromInt16 = (samples: Int16Array, barCount = 48) => bucketPeaks(samples, 32768, barCount);

export function synthesizeVoiceMemo(seed = 1, durationSec = 4.2): SynthesizedAudio {
  const sampleRate = 16000, n = Math.floor(sampleRate * durationSec), pcm = new Int16Array(n);
  const baseFreq = 165 + ((seed * 37) % 110), steps = [0, 3, 5, 7, 5, 10, 7, 3];
  for (let i = 0; i < n; i++) {
    const t = i / sampleRate;
    const freq = baseFreq * 2 ** (steps[(Math.floor((t / durationSec) * steps.length) + seed) % steps.length] / 12);
    const env = Math.sin(((t * (3.2 + (seed % 3) * 0.5)) % 1) * Math.PI) * (Math.sin(t * 1.9 + seed) > -0.68 ? 1 : 0.08) * Math.min(1, t * 12, (durationSec - t) * 12);
    const wave = 0.55 * Math.sin(2 * Math.PI * freq * t) + 0.28 * Math.sin(2 * Math.PI * freq * 2.01 * t) + 0.12 * Math.sin(2 * Math.PI * freq * 3 * t);
    pcm[i] = Math.max(-32767, Math.min(32767, Math.round(wave * env * 0.42 * 32767)));
  }

  const buf = new ArrayBuffer(44 + pcm.byteLength), v = new DataView(buf);
  const str = (off: number, s: string) => { for (let i = 0; i < s.length; i++) v.setUint8(off + i, s.charCodeAt(i)); };
  str(0, "RIFF"); v.setUint32(4, 36 + pcm.byteLength, true); str(8, "WAVE"); str(12, "fmt ");
  v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, 1, true);
  v.setUint32(24, sampleRate, true); v.setUint32(28, sampleRate * 2, true);
  v.setUint16(32, 2, true); v.setUint16(34, 16, true); str(36, "data"); v.setUint32(40, pcm.byteLength, true);
  for (let i = 0; i < n; i++) v.setInt16(44 + i * 2, pcm[i], true);

  return { wavBytes: new Uint8Array(buf), durationSec, peaks: computePeaksFromInt16(pcm, 48) };
}

export function createAudioBlobUrl(seed = 1, durationSec = 4.2) {
  const synth = synthesizeVoiceMemo(seed, durationSec);
  const blob = new Blob([new Uint8Array(synth.wavBytes)], { type: "audio/wav" });
  return { url: URL.createObjectURL(blob), durationSec: synth.durationSec, peaks: synth.peaks, byteSize: synth.wavBytes.byteLength };
}

export async function extractWaveformFromBlob(blob: Blob, barCount = 48) {
  const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
  if (!AudioCtx) return { peaks: Array.from({ length: barCount }, (_, i) => 0.25 + ((i * 19) % 70) / 100), durationSec: 5 };
  const ctx = new AudioCtx();
  try {
    const ab = await ctx.decodeAudioData(await blob.arrayBuffer());
    return { peaks: bucketPeaks(ab.getChannelData(0), 1, barCount), durationSec: ab.duration };
  } finally { await ctx.close(); }
}

export function formatDuration(seconds: number): string {
  const s = Math.max(0, Math.round(seconds));
  return `${Math.floor(s / 60)}:${(s % 60).toString().padStart(2, "0")}`;
}
