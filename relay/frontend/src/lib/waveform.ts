// Decodes an audio Blob once on upload and returns 48 normalized waveform bar heights (0.14..1.0)
export async function computeWaveformPeaks(file: Blob, barCount = 48): Promise<number[]> {
  // Standard Web Audio API context (closed in `finally` to avoid leaking browser audio hardware handles)
  const ctx = new AudioContext();
  try {
    // 1) Decode compressed audio (WAV/MP3/OGG) into raw floating-point PCM samples (-1.0 to +1.0)
    const ch = (await ctx.decodeAudioData(await file.arrayBuffer())).getChannelData(0);

    // 2) Divide the sample array into `barCount` equal-width time buckets
    const bucket = Math.max(1, Math.floor(ch.length / barCount));
    const peaks: number[] = [];
    let maxPeak = 0.001; // Non-zero floor prevents division by zero on completely silent clips

    // 3) Measure the loudest absolute amplitude inside each bucket
    for (let i = 0; i < barCount; i++) {
      let localMax = 0;
      for (let j = i * bucket; j < Math.min(ch.length, (i + 1) * bucket); j++) {
        localMax = Math.max(localMax, Math.abs(ch[j] ?? 0));
      }
      peaks.push(localMax);
      maxPeak = Math.max(maxPeak, localMax);
    }

    // 4) Normalize every bar to [0.14, 1.0] so quiet bars still remain visually clickable
    return peaks.map((p) => Number(Math.max(0.14, p / maxPeak).toFixed(3)));
  } finally {
    await ctx.close();
  }
}
