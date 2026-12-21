// Buckets raw PCM audio samples into normalized waveform bars matching Relay's web client
#[allow(dead_code)]
pub fn compute_waveform_peaks(samples: &[f32], bar_count: usize) -> Vec<f32> {
    if samples.is_empty() || bar_count == 0 { return vec![]; }
    let bucket = (samples.len() / bar_count).max(1);
    let peaks: Vec<f32> = (0..bar_count).map(|i| {
        let start = i * bucket;
        samples[start..(start + bucket).min(samples.len())].iter().fold(0.0_f32, |a, &s| a.max(s.abs()))
    }).collect();
    let global_max = peaks.iter().copied().fold(0.001_f32, f32::max);
    peaks.into_iter().map(|p| (p / global_max).max(0.14)).collect()
}
