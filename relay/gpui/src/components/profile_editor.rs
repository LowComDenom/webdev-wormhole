// Validated profile editor view syncing with Relay's PATCH /api/profile endpoint
use crate::api::UpdateProfileBody;
use crate::theme;
use gpui::{div, prelude::*, px, Context, IntoElement, Window};

pub struct ProfileEditor {
    model: UpdateProfileBody,
    saving: bool,
    notice: Option<(bool, String)>,
}

impl ProfileEditor {
    pub fn new(initial: UpdateProfileBody) -> Self {
        Self {
            model: initial,
            saving: false,
            notice: None,
        }
    }

    fn is_valid(&self) -> bool {
        self.model.display_name.trim().len() >= 2
    }

    #[allow(dead_code)]
    pub fn submit<F>(&mut self, cx: &mut Context<Self>, save_fn: F)
    where
        F: FnOnce(UpdateProfileBody) -> Result<(), String> + Send + 'static,
    {
        if !self.is_valid() || self.saving {
            return;
        }
        let payload = self.model.clone();
        self.saving = true;
        self.notice = None;
        cx.notify();

        cx.spawn(async move |this, mut cx| {
            let res = cx
                .background_executor()
                .spawn(async move { save_fn(payload) })
                .await;

            let _ = this.update(&mut cx, |view, cx| {
                view.saving = false;
                view.notice = Some(match res {
                    Ok(()) => (true, "Profile saved.".to_string()),
                    Err(e) => (false, format!("Save failed: {e}")),
                });
                cx.notify();
            });
        })
        .detach();
    }
}

impl Render for ProfileEditor {
    fn render(&mut self, _window: &mut Window, cx: &mut Context<Self>) -> impl IntoElement {
        let valid = self.is_valid();
        div()
            .flex()
            .flex_col()
            .gap(px(12.0))
            .p(px(18.0))
            .rounded(px(14.0))
            .border_1()
            .border_color(theme::border_astral())
            .bg(theme::surface_glass())
            .text_color(theme::text_primary())
            .child(div().text_sm().child(format!("Display Name: {}", self.model.display_name)))
            .when(!valid, |el| {
                el.child(
                    div()
                        .text_xs()
                        .text_color(theme::accent_rose())
                        .child("Display name must be at least 2 characters."),
                )
            })
            .child(div().text_sm().child(format!("Status: {}", self.model.status_text)))
            .child(div().text_sm().child(format!("Bio: {}", self.model.bio)))
            .when_some(self.notice.clone(), |el, (ok, msg)| {
                el.child(
                    div()
                        .text_xs()
                        .text_color(if ok {
                            theme::accent_emerald()
                        } else {
                            theme::accent_rose()
                        })
                        .child(msg),
                )
            })
            .child(
                div()
                    .id("save-profile-btn")
                    .px(px(14.0))
                    .py(px(8.0))
                    .rounded(px(8.0))
                    .bg(if self.saving || !valid {
                        theme::border_astral()
                    } else {
                        theme::accent_violet()
                    })
                    .cursor_pointer()
                    .child(if self.saving {
                        "Saving..."
                    } else {
                        "Save Profile"
                    })
                    .on_click(cx.listener(|_this, _evt, _win, cx| {
                        cx.notify();
                    })),
            )
    }
}
