/**
 * Synthesizes real playable PCM WAV audio files in memory plus deterministic
 * normalized waveform peaks so voice notes work completely offline in any browser.
 */

export interface SynthesizedAudio {
  wavBytes: Uint8Array;
  durationSec: number;
  peaks: number[];
}

function writeAscii(view: DataView, offset: number, str: string) {
  for (let i = 0; i < str.length; i++) {
    view.setUint8(offset + i, str.charCodeAt(i));
  }
}

export function synthesizeVoiceMemo(seed = 1, durationSec = 4.2): SynthesizedAudio {
  const sampleRate = 16000;
  const numSamples = Math.floor(sampleRate * durationSec);
  const pcm = new Int16Array(numSamples);

  const baseFreq = 165 + ((seed * 37) % 110);
  const melodySteps = [0, 3, 5, 7, 5, 10, 7, 3];

  for (let i = 0; i < numSamples; i++) {
    const t = i / sampleRate;
    const stepIdx = Math.floor((t / durationSec) * melodySteps.length);
    const semitones = melodySteps[(stepIdx + seed) % melodySteps.length];
    const freq = baseFreq * Math.pow(2, semitones / 12);

    // Speech-like syllable amplitude envelope
    const syllablePhase = (t * (3.2 + (seed % 3) * 0.5)) % 1;
    const pauseMask = Math.sin(t * 1.9 + seed) > -0.68 ? 1 : 0.08;
    const syllableEnv = Math.sin(syllablePhase * Math.PI) * pauseMask;

    // Gentle fade-in / fade-out
    const edgeFade = Math.min(1, t * 12, (durationSec - t) * 12);

    // Harmonic formant-like tone
    const wave =
      0.55 * Math.sin(2 * Math.PI * freq * t) +
      0.28 * Math.sin(2 * Math.PI * freq * 2.01 * t) +
      0.12 * Math.sin(2 * Math.PI * freq * 3.0 * t);

    const sample = wave * syllableEnv * edgeFade * 0.42;
    pcm[i] = Math.max(-32767, Math.min(32767, Math.round(sample * 32767)));
  }

  const buffer = new ArrayBuffer(44 + pcm.byteLength);
  const view = new DataView(buffer);

  writeAscii(view, 0, "RIFF");
  view.setUint32(4, 36 + pcm.byteLength, true);
  writeAscii(view, 8, "WAVE");
  writeAscii(view, 12, "fmt ");
  view.setUint32(16, 16, true); // PCM chunk size
  view.setUint16(20, 1, true); // Linear PCM
  view.setUint16(22, 1, true); // Mono
  view.setUint32(24, sampleRate, true);
  view.setUint32(28, sampleRate * 2, true); // byte rate
  view.setUint16(32, 2, true); // block align
  view.setUint16(34, 16, true); // bits per sample
  writeAscii(view, 36, "data");
  view.setUint32(40, pcm.byteLength, true);

  for (let i = 0; i < numSamples; i++) {
    view.setInt16(44 + i * 2, pcm[i], true);
  }

  const peaks = computePeaksFromInt16(pcm, 48);
  return {
    wavBytes: new Uint8Array(buffer),
    durationSec,
    peaks,
  };
}

export function computePeaksFromInt16(samples: Int16Array, barCount = 48): number[] {
  const chunkSize = Math.max(1, Math.floor(samples.length / barCount));
  const raw: number[] = [];
  let maxVal = 0.001;

  for (let i = 0; i < barCount; i++) {
    const start = i * chunkSize;
    const end = Math.min(samples.length, start + chunkSize);
    let peak = 0;
    for (let j = start; j < end; j++) {
      const abs = Math.abs(samples[j]) / 32768;
      if (abs > peak) peak = abs;
    }
    raw.push(peak);
    if (peak > maxVal) maxVal = peak;
  }

  return raw.map((v) => Number(Math.max(0.14, Math.min(1, v / maxVal)).toFixed(3)));
}

export function createAudioBlobUrl(seed = 1, durationSec = 4.2): {
  url: string;
  durationSec: number;
  peaks: number[];
  byteSize: number;
} {
  const synth = synthesizeVoiceMemo(seed, durationSec);
  const copy = new Uint8Array(synth.wavBytes.byteLength);
  copy.set(synth.wavBytes);
  const blob = new Blob([copy], { type: "audio/wav" });
  return {
    url: URL.createObjectURL(blob),
    durationSec: synth.durationSec,
    peaks: synth.peaks,
    byteSize: synth.wavBytes.byteLength,
  };
}

export async function extractWaveformFromBlob(blob: Blob, barCount = 48): Promise<{
  peaks: number[];
  durationSec: number;
}> {
  const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
  if (!AudioCtx) {
    return { peaks: Array.from({ length: barCount }, (_, i) => 0.25 + ((i * 19) % 70) / 100), durationSec: 5 };
  }
  const ctx = new AudioCtx();
  try {
    const arr = await blob.arrayBuffer();
    const audioBuffer = await ctx.decodeAudioData(arr);
    const channel = audioBuffer.getChannelData(0);
    const chunkSize = Math.max(1, Math.floor(channel.length / barCount));
    const raw: number[] = [];
    let maxVal = 0.001;
    for (let i = 0; i < barCount; i++) {
      const start = i * chunkSize;
      const end = Math.min(channel.length, start + chunkSize);
      let peak = 0;
      for (let j = start; j < end; j++) {
        const abs = Math.abs(channel[j]);
        if (abs > peak) peak = abs;
      }
      raw.push(peak);
      if (peak > maxVal) maxVal = peak;
    }
    return {
      peaks: raw.map((v) => Number(Math.max(0.14, Math.min(1, v / maxVal)).toFixed(3))),
      durationSec: audioBuffer.duration,
    };
  } finally {
    await ctx.close();
  }
}

export function formatDuration(seconds: number): string {
  const s = Math.max(0, Math.round(seconds));
  const m = Math.floor(s / 60);
  const rem = s % 60;
  return `${m}:${rem.toString().padStart(2, "0")}`;
}
