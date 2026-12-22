// Validated profile editor view syncing with Relay's PATCH /api/profile endpoint
use crate::{api::UpdateProfileBody, theme};
use gpui::{div, prelude::*, px, Context, IntoElement, Window};

// Stores form fields, in-flight saving flag, and a (success, message) status notice
pub struct ProfileEditor { model: UpdateProfileBody, saving: bool, notice: Option<(bool, String)> }

impl ProfileEditor {
    pub fn new(model: UpdateProfileBody) -> Self { Self { model, saving: false, notice: None } }

    // Derived client-side validity check mirroring backend Zod 4 min(2) rule
    fn is_valid(&self) -> bool { self.model.display_name.trim().len() >= 2 }

    // Validate synchronously in Rust, then dispatch PATCH /api/profile on GPUI's background executor
    #[allow(dead_code)]
    pub fn submit<F: FnOnce(UpdateProfileBody) -> Result<(), String> + Send + 'static>(&mut self, cx: &mut Context<Self>, save_fn: F) {
        if !self.is_valid() || self.saving { return; }
        let payload = self.model.clone();
        self.saving = true; self.notice = None;
        cx.notify(); // Immediately switch button label to "Saving..."

        cx.spawn(async move |this, mut cx| {
            let res = cx.background_executor().spawn(async move { save_fn(payload) }).await;
            let _ = this.update(&mut cx, |v, cx| {
                v.saving = false;
                v.notice = Some(res.map(|()| (true, "Profile saved.".into())).unwrap_or_else(|e| (false, format!("Save failed: {e}"))));
                cx.notify(); // Re-render with success or failure notice
            });
        }).detach();
    }
}

impl Render for ProfileEditor {
    fn render(&mut self, _w: &mut Window, cx: &mut Context<Self>) -> impl IntoElement {
        let valid = self.is_valid();
        div().flex().flex_col().gap(px(12.0)).p(px(18.0)).rounded(px(14.0)).border_1().border_color(theme::border_astral()).bg(theme::surface_glass()).text_color(theme::text_primary())
            .child(div().text_sm().child(format!("Display Name: {}", self.model.display_name)))
            // Inline validation warning rendered whenever display_name is fewer than 2 characters
            .when(!valid, |el| el.child(div().text_xs().text_color(theme::accent_rose()).child("Display name must be at least 2 characters.")))
            .child(div().text_sm().child(format!("Status: {}", self.model.status_text)))
            .child(div().text_sm().child(format!("Bio: {}", self.model.bio)))
            // Status feedback styled emerald on success or rose on HTTP/network error
            .when_some(self.notice.clone(), |el, (ok, msg)| el.child(div().text_xs().text_color(if ok { theme::accent_emerald() } else { theme::accent_rose() }).child(msg)))
            .child(
                div().id("save-profile-btn").px(px(14.0)).py(px(8.0)).rounded(px(8.0))
                    .bg(if self.saving || !valid { theme::border_astral() } else { theme::accent_violet() }).cursor_pointer()
                    .child(if self.saving { "Saving..." } else { "Save Profile" })
                    .on_click(cx.listener(|_this, _e, _w, cx| cx.notify())),
            )
    }
}
