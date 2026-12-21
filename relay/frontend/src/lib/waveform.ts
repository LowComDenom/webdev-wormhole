// Decodes an uploaded or recorded audio Blob once and returns 48 bar heights (0.14..1.0)
export async function computeWaveformPeaks(file: Blob, barCount = 48): Promise<number[]> {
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
        localMax = Math.max(localMax, Math.abs(channel[j] ?? 0));
      }
      peaks.push(localMax);
      maxPeak = Math.max(maxPeak, localMax);
    }

    return peaks.map((p) => Number(Math.max(0.14, p / maxPeak).toFixed(3)));
  } finally {
    await ctx.close();
  }
}
