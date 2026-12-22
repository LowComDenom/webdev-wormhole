// Proportional GPU-rendered bar chart displaying Relay's SQL user activity statistics
use crate::theme;
use gpui::{div, prelude::*, px, Context, IntoElement, Window};

#[derive(Clone)]
pub struct DayActivity { pub label: String, pub count: u64 }
pub struct ActivityBars { days: Vec<DayActivity> }

impl ActivityBars {
    pub fn new(days: Vec<DayActivity>) -> Self { Self { days } }
    // Called by RelayApp once `/api/stats` finishes loading on the background executor
    pub fn set_days(&mut self, days: Vec<DayActivity>) { self.days = days; }
}

impl Render for ActivityBars {
    fn render(&mut self, _w: &mut Window, _cx: &mut Context<Self>) -> impl IntoElement {
        // Compute derived max on the fly; `.max(1)` prevents 0/0 NaN when every count is zero
        let max_count = self.days.iter().map(|d| d.count).max().unwrap_or(1).max(1) as f32;

        // Flex row aligned to the bottom baseline so bars grow upward cleanly
        div().flex().items_end().gap(px(10.0)).h(px(184.0)).p(px(18.0)).rounded(px(14.0)).border_1().border_color(theme::border_astral()).bg(theme::surface_glass())
            .children(self.days.iter().map(|d| {
                // Scale each bar up to 128px tall with a 4px floor so zero-count days stay visible
                let h = ((d.count as f32 / max_count) * 128.0).max(4.0);
                div().flex().flex_col().flex_1().items_center().justify_end().gap(px(6.0))
                    .child(div().w_full().h(px(h)).rounded_t(px(6.0)).bg(theme::accent_starlight()))
                    .child(div().text_xs().text_color(theme::text_muted()).child(d.label.clone()))
            }))
    }
}
