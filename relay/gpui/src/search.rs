// Structured search query operator parser mirroring frontend/src/lib/parseSearch.ts
#[derive(Debug, Clone, PartialEq, Eq)]
pub struct ParsedSearchQuery { pub text: String, pub filter_kind: Option<String>, pub from_handle: Option<String> }

#[allow(dead_code)]
pub fn parse_search_query(raw: &str) -> ParsedSearchQuery {
    let (mut filter_kind, mut from_handle, mut remaining) = (None, None, Vec::new());
    for token in raw.split_whitespace() {
        let lower = token.to_lowercase();
        if let Some(val) = lower.strip_prefix("has:") {
            match val {
                "image" | "img" => filter_kind = Some("image".into()),
                "audio" | "voice" => filter_kind = Some("audio".into()),
                _ => remaining.push(token),
            }
        } else if let Some(h) = lower.strip_prefix("from:") {
            let cleaned = h.trim_start_matches('@');
            if !cleaned.is_empty() { from_handle = Some(cleaned.into()); }
        } else { remaining.push(token); }
    }
    ParsedSearchQuery { text: remaining.join(" "), filter_kind, from_handle }
}
