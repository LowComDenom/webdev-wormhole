import { describe, expect, it } from "vitest";
import { formatDuration, synthesizeVoiceMemo } from "./audioSynth";

describe("audioSynth", () => {
  it("generates a valid RIFF/WAVE header and normalized peaks", () => {
    const out = synthesizeVoiceMemo(2, 1.5);
    const header = String.fromCharCode(...out.wavBytes.slice(0, 4));
    const wave = String.fromCharCode(...out.wavBytes.slice(8, 12));
    expect(header).toBe("RIFF");
    expect(wave).toBe("WAVE");
    expect(out.peaks).toHaveLength(48);
    expect(Math.max(...out.peaks)).toBeLessThanOrEqual(1);
    expect(Math.min(...out.peaks)).toBeGreaterThan(0);
  });

  it("formats durations cleanly", () => {
    expect(formatDuration(0)).toBe("0:00");
    expect(formatDuration(65)).toBe("1:05");
  });
});
