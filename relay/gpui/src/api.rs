// Typed HTTPS REST client (with persistent cookie jar) and wss:// WebSocket room connector
// matching every endpoint and camelCase DTO exposed by relay/backend/src/server/routes/api.ts.
use futures_util::StreamExt;
use reqwest::cookie::{CookieStore, Jar};
use reqwest::header::COOKIE;
use reqwest::{Client, Url};
use serde::{Deserialize, Serialize};
use std::sync::Arc;
use tokio_tungstenite::connect_async;
use tokio_tungstenite::tungstenite::client::IntoClientRequest;

#[derive(Debug, Clone, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct UserDto {
    pub id: String,
    pub email: String,
    pub handle: String,
    pub display_name: String,
    pub bio: String,
    pub status_text: String,
    pub accent_color: String,
}

#[derive(Debug, Clone, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct ConversationDto {
    pub id: String,
    pub kind: String,
    pub title: Option<String>,
    pub member_count: u64,
}

#[derive(Debug, Clone, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct MessageDto {
    pub id: String,
    pub conversation_id: String,
    pub body: String,
    pub sender_name: Option<String>,
    pub sender_handle: Option<String>,
    pub created_at: i64,
    #[serde(default)]
    pub pending: bool,
}

#[derive(Debug, Clone, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct UserStatDto {
    pub handle: String,
    pub message_count: u64,
    pub attachment_count: u64,
    pub avg_reply_sec: Option<f64>,
    pub activity_rank: u64,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct UpdateProfileBody {
    pub display_name: String,
    pub bio: String,
    pub status_text: String,
}

#[derive(Debug, Clone, Deserialize)]
pub struct WsRoomEvent {
    #[serde(rename = "type")]
    pub kind: String,
    pub payload: serde_json::Value,
}

#[derive(Clone)]
pub struct RelayClient {
    base_url: String,
    http: Client,
    cookie_jar: Arc<Jar>,
}

impl RelayClient {
    /// Builds a client from `RELAY_API_URL` (defaults to local Wrangler on :8787)
    /// and optionally seeds `RELAY_SESSION_COOKIE` for OAuth/Passkey sessions.
    pub fn from_env() -> Result<Self, String> {
        let base_url = std::env::var("RELAY_API_URL")
            .unwrap_or_else(|_| "http://localhost:8787".to_string())
            .trim_end_matches('/')
            .to_string();

        let jar = Arc::new(Jar::default());
        if let Ok(raw_cookie) = std::env::var("RELAY_SESSION_COOKIE") {
            let trimmed = raw_cookie.trim();
            if !trimmed.is_empty() {
                if let Ok(url) = base_url.parse::<Url>() {
                    jar.add_cookie_str(&format!("relay_session={trimmed}"), &url);
                }
            }
        }

        let http = Client::builder()
            .cookie_provider(jar.clone())
            .build()
            .map_err(|e| format!("Failed to initialize reqwest client: {e}"))?;

        Ok(Self {
            base_url,
            http,
            cookie_jar: jar,
        })
    }

    pub fn base_url(&self) -> &str {
        &self.base_url
    }

    /// Computes the matching ws:// or wss:// URL for a Durable Object ChatRoom.
    pub fn ws_url(&self, conversation_id: &str) -> String {
        let ws_base = self
            .base_url
            .replacen("https://", "wss://", 1)
            .replacen("http://", "ws://", 1);
        format!("{ws_base}/api/ws/{conversation_id}")
    }

    /// Registers or signs in a demo user on a local/dev Relay backend, saving the session cookie.
    #[allow(dead_code)]
    pub async fn dev_register(
        &self,
        email: &str,
        handle: &str,
        display_name: &str,
    ) -> Result<String, String> {
        #[derive(Serialize)]
        #[serde(rename_all = "camelCase")]
        struct Body<'a> {
            email: &'a str,
            handle: &'a str,
            display_name: &'a str,
        }
        #[derive(Deserialize)]
        #[serde(rename_all = "camelCase")]
        struct Resp {
            user_id: String,
        }
        let resp = self
            .http
            .post(format!("{}/api/auth/dev-register", self.base_url))
            .json(&Body {
                email,
                handle,
                display_name,
            })
            .send()
            .await
            .map_err(|e| e.to_string())?
            .error_for_status()
            .map_err(|e| e.to_string())?
            .json::<Resp>()
            .await
            .map_err(|e| e.to_string())?;
        Ok(resp.user_id)
    }

    #[allow(dead_code)]
    pub async fn fetch_me(&self) -> Result<Option<UserDto>, String> {
        #[derive(Deserialize)]
        struct Resp {
            user: Option<UserDto>,
        }
        let resp = self
            .http
            .get(format!("{}/api/me", self.base_url))
            .send()
            .await
            .map_err(|e| e.to_string())?
            .error_for_status()
            .map_err(|e| e.to_string())?
            .json::<Resp>()
            .await
            .map_err(|e| e.to_string())?;
        Ok(resp.user)
    }

    pub async fn fetch_conversations(&self) -> Result<Vec<ConversationDto>, String> {
        #[derive(Deserialize)]
        struct Resp {
            conversations: Vec<ConversationDto>,
        }
        let resp = self
            .http
            .get(format!("{}/api/conversations", self.base_url))
            .send()
            .await
            .map_err(|e| e.to_string())?
            .error_for_status()
            .map_err(|e| e.to_string())?
            .json::<Resp>()
            .await
            .map_err(|e| e.to_string())?;
        Ok(resp.conversations)
    }

    pub async fn fetch_messages(&self, conversation_id: &str) -> Result<Vec<MessageDto>, String> {
        #[derive(Deserialize)]
        struct Resp {
            messages: Vec<MessageDto>,
        }
        let resp = self
            .http
            .get(format!(
                "{}/api/conversations/{conversation_id}/messages",
                self.base_url
            ))
            .send()
            .await
            .map_err(|e| e.to_string())?
            .error_for_status()
            .map_err(|e| e.to_string())?
            .json::<Resp>()
            .await
            .map_err(|e| e.to_string())?;
        Ok(resp.messages)
    }

    pub async fn send_message(
        &self,
        conversation_id: &str,
        body: &str,
    ) -> Result<MessageDto, String> {
        #[derive(Serialize)]
        struct Body<'a> {
            body: &'a str,
        }
        let resp = self
            .http
            .post(format!(
                "{}/api/conversations/{conversation_id}/messages",
                self.base_url
            ))
            .json(&Body { body })
            .send()
            .await
            .map_err(|e| e.to_string())?
            .error_for_status()
            .map_err(|e| e.to_string())?
            .json::<MessageDto>()
            .await
            .map_err(|e| e.to_string())?;
        Ok(resp)
    }

    #[allow(dead_code)]
    pub async fn search_conversation(
        &self,
        conversation_id: &str,
        query: &str,
    ) -> Result<serde_json::Value, String> {
        let resp = self
            .http
            .get(format!(
                "{}/api/conversations/{conversation_id}/search",
                self.base_url
            ))
            .query(&[("q", query)])
            .send()
            .await
            .map_err(|e| e.to_string())?
            .error_for_status()
            .map_err(|e| e.to_string())?
            .json::<serde_json::Value>()
            .await
            .map_err(|e| e.to_string())?;
        Ok(resp)
    }

    pub async fn update_profile(&self, input: UpdateProfileBody) -> Result<(), String> {
        self.http
            .patch(format!("{}/api/profile", self.base_url))
            .json(&input)
            .send()
            .await
            .map_err(|e| e.to_string())?
            .error_for_status()
            .map_err(|e| e.to_string())?;
        Ok(())
    }

    pub async fn fetch_stats(&self) -> Result<Vec<UserStatDto>, String> {
        #[derive(Deserialize)]
        struct Resp {
            stats: Vec<UserStatDto>,
        }
        let resp = self
            .http
            .get(format!("{}/api/stats", self.base_url))
            .send()
            .await
            .map_err(|e| e.to_string())?
            .error_for_status()
            .map_err(|e| e.to_string())?
            .json::<Resp>()
            .await
            .map_err(|e| e.to_string())?;
        Ok(resp.stats)
    }

    /// Connects to Relay's Durable Object WebSocket room with Cookie forwarding.
    #[allow(dead_code)]
    pub async fn connect_room_ws(
        &self,
        conversation_id: &str,
        mut on_event: impl FnMut(WsRoomEvent) + Send,
    ) -> Result<(), String> {
        let url = self.ws_url(conversation_id);
        let mut req = url
            .into_client_request()
            .map_err(|e| format!("Invalid WS request: {e}"))?;

        if let Ok(origin_url) = self.base_url.parse::<Url>() {
            if let Some(cookie_hdr) = self.cookie_jar.cookies(&origin_url) {
                req.headers_mut().insert(COOKIE, cookie_hdr);
            }
        }

        let (mut ws, _) = connect_async(req)
            .await
            .map_err(|e| format!("WebSocket connection failed: {e}"))?;

        while let Some(Ok(frame)) = ws.next().await {
            if let Ok(text) = frame.to_text() {
                if let Ok(event) = serde_json::from_str::<WsRoomEvent>(text) {
                    on_event(event);
                }
            }
        }
        Ok(())
    }
}
