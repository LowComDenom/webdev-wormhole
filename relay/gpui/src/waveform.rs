// Buckets raw f32 PCM audio samples (-1.0..+1.0) into normalized waveform bars matching Relay's web client
#[allow(dead_code)]
pub fn compute_waveform_peaks(samples: &[f32], bar_count: usize) -> Vec<f32> {
    // Guard against empty audio buffers or zero requested bars
    if samples.is_empty() || bar_count == 0 { return vec![]; }

    // 1) Compute samples per bar (clamped to >= 1 for very short clips)
    let bucket = (samples.len() / bar_count).max(1);

    // 2) Find the peak absolute amplitude inside each bucket slice
    let peaks: Vec<f32> = (0..bar_count).map(|i| {
        let start = i * bucket;
        samples[start..(start + bucket).min(samples.len())]
            .iter()
            .fold(0.0_f32, |a, &s| a.max(s.abs()))
    }).collect();

    // 3) Normalize against global peak (0.001 floor prevents NaN on silence; 0.14 floor keeps bars visible)
    let global_max = peaks.iter().copied().fold(0.001_f32, f32::max);
    peaks.into_iter().map(|p| (p / global_max).max(0.14)).collect()
}
