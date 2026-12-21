// Decodes an audio Blob once and returns 48 normalized bar heights (0.14..1.0)
export async function computeWaveformPeaks(file: Blob, barCount = 48): Promise<number[]> {
  const ctx = new AudioContext();
  try {
    const ch = (await ctx.decodeAudioData(await file.arrayBuffer())).getChannelData(0);
    const bucket = Math.max(1, Math.floor(ch.length / barCount));
    const peaks: number[] = [];
    let maxPeak = 0.001;
    for (let i = 0; i < barCount; i++) {
      let localMax = 0;
      for (let j = i * bucket; j < Math.min(ch.length, (i + 1) * bucket); j++) localMax = Math.max(localMax, Math.abs(ch[j] ?? 0));
      peaks.push(localMax);
      maxPeak = Math.max(maxPeak, localMax);
    }
    return peaks.map((p) => Number(Math.max(0.14, p / maxPeak).toFixed(3)));
  } finally {
    await ctx.close();
  }
}
