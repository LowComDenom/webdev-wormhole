// Proportional GPU-rendered bar chart displaying Relay's user activity statistics
use crate::theme;
use gpui::{div, prelude::*, px, Context, IntoElement, Window};

#[derive(Clone)]
pub struct DayActivity {
    pub label: String,
    pub count: u64,
}

pub struct ActivityBars {
    days: Vec<DayActivity>,
}

impl ActivityBars {
    pub fn new(days: Vec<DayActivity>) -> Self {
        Self { days }
    }

    pub fn set_days(&mut self, days: Vec<DayActivity>) {
        self.days = days;
    }
}

impl Render for ActivityBars {
    fn render(&mut self, _window: &mut Window, _cx: &mut Context<Self>) -> impl IntoElement {
        // Floor at 1 so empty stats datasets never divide by zero
        let max_count = self.days.iter().map(|d| d.count).max().unwrap_or(1).max(1) as f32;
        let max_bar_px = 128.0_f32;

        div()
            .flex()
            .items_end()
            .gap(px(10.0))
            .h(px(184.0))
            .p(px(18.0))
            .rounded(px(14.0))
            .border_1()
            .border_color(theme::border_astral())
            .bg(theme::surface_glass())
            .children(self.days.iter().map(|day| {
                let bar_px = ((day.count as f32 / max_count) * max_bar_px).max(4.0);
                div()
                    .flex()
                    .flex_col()
                    .flex_1()
                    .items_center()
                    .justify_end()
                    .gap(px(6.0))
                    .child(
                        div()
                            .w_full()
                            .h(px(bar_px))
                            .rounded_t(px(6.0))
                            .bg(theme::accent_starlight()),
                    )
                    .child(
                        div()
                            .text_xs()
                            .text_color(theme::text_muted())
                            .child(day.label.clone()),
                    )
            }))
    }
}
