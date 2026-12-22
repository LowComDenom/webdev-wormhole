// Typed HTTPS REST client (with persistent cookie jar) and wss:// WebSocket room connector
// matching every endpoint and camelCase DTO in relay/backend/src/server/routes/api.ts.
use futures_util::StreamExt;
use reqwest::cookie::{CookieStore, Jar};
use reqwest::{header::COOKIE, Client, Url};
use serde::{de::DeserializeOwned, Deserialize, Serialize};
use std::sync::Arc;
use tokio_tungstenite::{connect_async, tungstenite::client::IntoClientRequest};

// DTO structs mirror Relay's JSON payloads; `rename_all = "camelCase"` maps snake_case <-> camelCase automatically
#[derive(Debug, Clone, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct UserDto {
    pub id: String, pub email: String, pub handle: String,
    pub display_name: String, pub bio: String, pub status_text: String, pub accent_color: String,
    pub avatar_url: Option<String>,
}

#[derive(Debug, Clone, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct ConversationDto { pub id: String, pub kind: String, pub title: Option<String>, pub member_count: u64 }

#[derive(Debug, Clone, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct MessageDto {
    pub id: String, pub conversation_id: String, pub body: String,
    pub sender_name: Option<String>, pub sender_handle: Option<String>, pub sender_avatar_url: Option<String>, pub created_at: i64,
    #[serde(default)] pub pending: bool, // Local-only flag used during optimistic UI sends
}

#[derive(Debug, Clone, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct UserStatDto {
    pub handle: String, pub message_count: u64, pub attachment_count: u64,
    pub avg_reply_sec: Option<f64>, pub activity_rank: u64,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct UpdateProfileBody {
    pub display_name: String, pub bio: String, pub status_text: String,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub avatar_url: Option<String>,
}

#[derive(Debug, Clone, Deserialize)]
pub struct WsRoomEvent { #[serde(rename = "type")] pub kind: String, pub payload: serde_json::Value }

// Cloneable client holding a pooled reqwest::Client and an Arc<Jar> storing HttpOnly session cookies
#[derive(Clone)]
pub struct RelayClient { base_url: String, http: Client, cookie_jar: Arc<Jar> }

impl RelayClient {
    // Initialize from RELAY_API_URL (defaulting to local Wrangler) + optional pre-authenticated RELAY_SESSION_COOKIE
    pub fn from_env() -> Result<Self, String> {
        let base_url = std::env::var("RELAY_API_URL").unwrap_or_else(|_| "http://localhost:8787".into()).trim_end_matches('/').to_string();
        let jar = Arc::new(Jar::default());
        // Seed the cookie jar if the user exported an existing browser relay_session cookie
        if let (Ok(raw), Ok(url)) = (std::env::var("RELAY_SESSION_COOKIE"), base_url.parse::<Url>()) {
            if !raw.trim().is_empty() { jar.add_cookie_str(&format!("relay_session={}", raw.trim()), &url); }
        }
        // Attach the shared cookie jar to reqwest so Set-Cookie responses persist across subsequent calls
        let http = Client::builder().cookie_provider(jar.clone()).build().map_err(|e| format!("HTTP init failed: {e}"))?;
        Ok(Self { base_url, http, cookie_jar: jar })
    }

    pub fn base_url(&self) -> &str { &self.base_url }

    // Convert https:// -> wss:// (or http:// -> ws://) for Durable Object WebSocket room upgrades
    pub fn ws_url(&self, conversation_id: &str) -> String {
        format!("{}/api/ws/{conversation_id}", self.base_url.replacen("https://", "wss://", 1).replacen("http://", "ws://", 1))
    }

    // Generic GET helper: verifies 2xx via error_for_status() before deserializing JSON into T
    async fn get_json<T: DeserializeOwned>(&self, path: &str) -> Result<T, String> {
        self.http.get(format!("{}{path}", self.base_url)).send().await.map_err(|e| e.to_string())?
            .error_for_status().map_err(|e| e.to_string())?.json::<T>().await.map_err(|e| e.to_string())
    }

    // Generic POST helper: serializes body B as JSON and deserializes response JSON into T
    async fn post_json<B: Serialize, T: DeserializeOwned>(&self, path: &str, body: &B) -> Result<T, String> {
        self.http.post(format!("{}{path}", self.base_url)).json(body).send().await.map_err(|e| e.to_string())?
            .error_for_status().map_err(|e| e.to_string())?.json::<T>().await.map_err(|e| e.to_string())
    }

    // Local demo registration endpoint (stores the returned relay_session cookie inside self.cookie_jar)
    #[allow(dead_code)]
    pub async fn dev_register(&self, email: &str, handle: &str, display_name: &str) -> Result<String, String> {
        #[derive(Serialize)] #[serde(rename_all = "camelCase")] struct Req<'a> { email: &'a str, handle: &'a str, display_name: &'a str }
        #[derive(Deserialize)] #[serde(rename_all = "camelCase")] struct Resp { user_id: String }
        Ok(self.post_json::<_, Resp>("/api/auth/dev-register", &Req { email, handle, display_name }).await?.user_id)
    }

    #[allow(dead_code)]
    pub async fn fetch_me(&self) -> Result<Option<UserDto>, String> {
        #[derive(Deserialize)] struct Resp { user: Option<UserDto> }
        Ok(self.get_json::<Resp>("/api/me").await?.user)
    }

    pub async fn fetch_conversations(&self) -> Result<Vec<ConversationDto>, String> {
        #[derive(Deserialize)] struct Resp { conversations: Vec<ConversationDto> }
        Ok(self.get_json::<Resp>("/api/conversations").await?.conversations)
    }

    pub async fn fetch_messages(&self, conversation_id: &str) -> Result<Vec<MessageDto>, String> {
        #[derive(Deserialize)] struct Resp { messages: Vec<MessageDto> }
        Ok(self.get_json::<Resp>(&format!("/api/conversations/{conversation_id}/messages")).await?.messages)
    }

    pub async fn send_message(&self, conversation_id: &str, body: &str) -> Result<MessageDto, String> {
        #[derive(Serialize)] struct Req<'a> { body: &'a str }
        self.post_json(&format!("/api/conversations/{conversation_id}/messages"), &Req { body }).await
    }

    #[allow(dead_code)]
    pub async fn search_conversation(&self, conversation_id: &str, query: &str) -> Result<serde_json::Value, String> {
        self.http.get(format!("{}/api/conversations/{conversation_id}/search", self.base_url)).query(&[("q", query)])
            .send().await.map_err(|e| e.to_string())?.error_for_status().map_err(|e| e.to_string())?
            .json::<serde_json::Value>().await.map_err(|e| e.to_string())
    }

    pub async fn update_profile(&self, input: UpdateProfileBody) -> Result<(), String> {
        self.http.patch(format!("{}/api/profile", self.base_url)).json(&input).send().await.map_err(|e| e.to_string())?
            .error_for_status().map_err(|e| e.to_string())?;
        Ok(())
    }

    // Upload a local PNG/JPEG/WebP avatar via multipart/form-data to POST /api/profile/avatar
    #[allow(dead_code)]
    pub async fn upload_avatar(&self, file_path: &std::path::Path) -> Result<String, String> {
        let bytes = std::fs::read(file_path).map_err(|e| format!("Read failed: {e}"))?;
        let name = file_path.file_name().and_then(|n| n.to_str()).unwrap_or("avatar.png").to_string();
        let part = reqwest::multipart::Part::bytes(bytes).file_name(name);
        let form = reqwest::multipart::Form::new().part("file", part);
        #[derive(Deserialize)] #[serde(rename_all = "camelCase")] struct Resp { avatar_url: String }
        let resp = self.http.post(format!("{}/api/profile/avatar", self.base_url)).multipart(form)
            .send().await.map_err(|e| e.to_string())?.error_for_status().map_err(|e| e.to_string())?
            .json::<Resp>().await.map_err(|e| e.to_string())?;
        Ok(resp.avatar_url)
    }

    // Remove the caller's profile picture via DELETE /api/profile/avatar (reverts to initials fallback)
    #[allow(dead_code)]
    pub async fn remove_avatar(&self) -> Result<(), String> {
        self.http.delete(format!("{}/api/profile/avatar", self.base_url)).send().await.map_err(|e| e.to_string())?
            .error_for_status().map_err(|e| e.to_string())?;
        Ok(())
    }

    pub async fn fetch_stats(&self) -> Result<Vec<UserStatDto>, String> {
        #[derive(Deserialize)] struct Resp { stats: Vec<UserStatDto> }
        Ok(self.get_json::<Resp>("/api/stats").await?.stats)
    }

    // Open an authenticated wss:// Durable Object stream by forwarding the cookie jar's Cookie header
    #[allow(dead_code)]
    pub async fn connect_room_ws(&self, conversation_id: &str, mut on_event: impl FnMut(WsRoomEvent) + Send) -> Result<(), String> {
        let mut req = self.ws_url(conversation_id).into_client_request().map_err(|e| format!("Invalid WS: {e}"))?;
        if let Some(hdr) = self.base_url.parse::<Url>().ok().and_then(|u| self.cookie_jar.cookies(&u)) {
            req.headers_mut().insert(COOKIE, hdr); // Forward HttpOnly relay_session during WS handshake
        }
        let (mut ws, _) = connect_async(req).await.map_err(|e| format!("WS failed: {e}"))?;
        // Stream incoming JSON frames and forward parsed events to the caller
        while let Some(Ok(frame)) = ws.next().await {
            if let Ok(Ok(ev)) = frame.to_text().map(serde_json::from_str::<WsRoomEvent>) { on_event(ev); }
        }
        Ok(())
    }
}
