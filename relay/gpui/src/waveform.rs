// Buckets raw PCM audio samples into normalized waveform bars matching Relay's web client
#[allow(dead_code)]
pub fn compute_waveform_peaks(samples: &[f32], bar_count: usize) -> Vec<f32> {
    if samples.is_empty() || bar_count == 0 {
        return vec![];
    }

    let bucket = (samples.len() / bar_count).max(1);
    let mut peaks = Vec::with_capacity(bar_count);
    let mut global_max = 0.001_f32;

    for i in 0..bar_count {
        let start = i * bucket;
        let end = (start + bucket).min(samples.len());
        let local_max = samples[start..end]
            .iter()
            .fold(0.0_f32, |acc, &s| acc.max(s.abs()));
        peaks.push(local_max);
        global_max = global_max.max(local_max);
    }

    peaks
        .into_iter()
        .map(|p| (p / global_max).max(0.14))
        .collect()
}
