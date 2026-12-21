// Structured search query operator parser mirroring frontend/src/lib/parseSearch.ts
#[derive(Debug, Clone, PartialEq, Eq)]
pub struct ParsedSearchQuery {
    pub text: String,
    pub filter_kind: Option<String>,
    pub from_handle: Option<String>,
}

/// Extracts `has:image`, `has:audio`, and `from:@handle` operators and returns clean search text.
#[allow(dead_code)]
pub fn parse_search_query(raw: &str) -> ParsedSearchQuery {
    let mut filter_kind = None;
    let mut from_handle = None;
    let mut remaining = Vec::new();

    for token in raw.split_whitespace() {
        let lower = token.to_lowercase();
        if let Some(val) = lower.strip_prefix("has:") {
            match val {
                "image" | "img" => filter_kind = Some("image".to_string()),
                "audio" | "voice" => filter_kind = Some("audio".to_string()),
                _ => remaining.push(token),
            }
        } else if let Some(handle) = lower.strip_prefix("from:") {
            let cleaned = handle.trim_start_matches('@');
            if !cleaned.is_empty() {
                from_handle = Some(cleaned.to_string());
            }
        } else {
            remaining.push(token);
        }
    }

    ParsedSearchQuery {
        text: remaining.join(" "),
        filter_kind,
        from_handle,
    }
}
