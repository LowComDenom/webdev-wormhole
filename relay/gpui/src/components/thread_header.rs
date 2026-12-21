// Optimistic chat thread component built with GPUI Entity/Render primitives
use crate::{api::MessageDto, theme};
use gpui::{div, prelude::*, px, Context, IntoElement, SharedString, Window};

pub struct ThreadHeader {
    title: SharedString, messages: Vec<MessageDto>, draft: String, syncing: bool, error: Option<String>,
}

impl ThreadHeader {
    pub fn new(title: impl Into<SharedString>, messages: Vec<MessageDto>) -> Self {
        Self { title: title.into(), messages, draft: String::new(), syncing: false, error: None }
    }
    pub fn set_room(&mut self, title: impl Into<SharedString>, messages: Vec<MessageDto>) {
        self.title = title.into(); self.messages = messages; self.error = None;
    }
    #[allow(dead_code)]
    pub fn set_draft(&mut self, text: String) { self.draft = text; }

    #[allow(dead_code)]
    pub fn send_optimistic<F: FnOnce(String) -> Result<MessageDto, String> + Send + 'static>(&mut self, cx: &mut Context<Self>, send_fn: F) {
        let text = self.draft.trim().to_string();
        if text.is_empty() { return; }
        self.draft.clear(); self.error = None;
        let temp_id = format!("tmp-{}", self.messages.len());
        self.messages.push(MessageDto { id: temp_id.clone(), conversation_id: String::new(), body: text.clone(), sender_name: Some("You".into()), sender_handle: None, created_at: 0, pending: true });
        self.syncing = true;
        cx.notify();

        cx.spawn(async move |this, mut cx| {
            let res = cx.background_executor().spawn(async move { send_fn(text) }).await;
            let _ = this.update(&mut cx, |v, cx| {
                v.syncing = false;
                match res {
                    Ok(saved) => if let Some(s) = v.messages.iter_mut().find(|m| m.id == temp_id) { *s = saved; },
                    Err(e) => { v.messages.retain(|m| m.id != temp_id); v.error = Some(e); }
                }
                cx.notify();
            });
        }).detach();
    }
}

impl Render for ThreadHeader {
    fn render(&mut self, _w: &mut Window, _cx: &mut Context<Self>) -> impl IntoElement {
        div().flex().flex_col().gap(px(12.0)).p(px(16.0)).rounded(px(14.0)).border_1().border_color(theme::border_astral()).bg(theme::surface_glass()).text_color(theme::text_primary())
            .child(
                div().flex().justify_between().items_center().pb(px(8.0)).border_b_1().border_color(theme::border_astral())
                    .child(div().text_sm().child(self.title.clone()))
                    .child(div().text_xs().text_color(theme::text_muted()).child(format!("{} messages{}", self.messages.len(), if self.syncing { " (syncing...)" } else { "" }))),
            )
            .children(self.messages.iter().map(|m| {
                let sender = m.sender_name.clone().or_else(|| m.sender_handle.as_ref().map(|h| format!("@{h}"))).unwrap_or_else(|| "Member".into());
                div().flex().flex_col().gap(px(3.0)).px(px(12.0)).py(px(8.0)).rounded(px(10.0)).bg(if m.pending { theme::border_astral() } else { theme::surface_elevated() })
                    .child(div().text_xs().text_color(theme::accent_starlight()).child(sender))
                    .child(div().text_sm().child(m.body.clone()))
            }))
            .when_some(self.error.clone(), |el, err| el.child(div().text_xs().text_color(theme::accent_rose()).child(err)))
    }
}
