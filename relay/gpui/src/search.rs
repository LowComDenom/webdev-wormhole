// Zero-regex structured search operator parser mirroring frontend/src/lib/parseSearch.ts
#[derive(Debug, Clone, PartialEq, Eq)]
pub struct ParsedSearchQuery {
    pub text: String,                // Clean keyword terms passed to Relay's BM25 ranker
    pub filter_kind: Option<String>, // Optional "image" or "audio" attachment filter
    pub from_handle: Option<String>, // Optional lowercase sender handle (without leading '@')
}

#[allow(dead_code)]
pub fn parse_search_query(raw: &str) -> ParsedSearchQuery {
    let (mut filter_kind, mut from_handle, mut remaining) = (None, None, Vec::new());

    // Inspect each whitespace-separated token for `has:` and `from:` prefixes
    for token in raw.split_whitespace() {
        let lower = token.to_lowercase();
        if let Some(val) = lower.strip_prefix("has:") {
            // Recognize attachment media filters; preserve unrecognized `has:` tokens as plain text
            match val {
                "image" | "img" => filter_kind = Some("image".into()),
                "audio" | "voice" => filter_kind = Some("audio".into()),
                _ => remaining.push(token),
            }
        } else if let Some(h) = lower.strip_prefix("from:") {
            // Strip optional '@' prefix so `from:@omar` and `from:omar` normalize identically
            let cleaned = h.trim_start_matches('@');
            if !cleaned.is_empty() { from_handle = Some(cleaned.into()); }
        } else {
            remaining.push(token);
        }
    }

    ParsedSearchQuery { text: remaining.join(" "), filter_kind, from_handle }
}
