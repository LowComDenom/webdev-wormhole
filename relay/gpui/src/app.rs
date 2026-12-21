// Root GPUI Render view wiring sidebar rooms, Chat/Profile/Stats views, and deployed Relay API calls
use crate::api::{ConversationDto, MessageDto, RelayClient, UpdateProfileBody, UserStatDto};
use crate::components::{activity_bars::{ActivityBars, DayActivity}, profile_editor::ProfileEditor, thread_header::ThreadHeader};
use crate::theme;
use gpui::{div, prelude::*, px, AppContext, Context, Entity, IntoElement, Window};

#[derive(Clone, Copy, PartialEq, Eq)]
enum ActiveTab { Chat, Profile, Stats }

pub struct RelayApp {
    client: RelayClient, tab: ActiveTab, conversations: Vec<ConversationDto>, active_id: Option<String>,
    thread: Entity<ThreadHeader>, profile: Entity<ProfileEditor>, stats_chart: Entity<ActivityBars>, status_banner: Option<String>,
}

impl RelayApp {
    pub fn new(client: RelayClient, cx: &mut Context<Self>) -> Self {
        let app = Self {
            client, tab: ActiveTab::Chat, conversations: vec![], active_id: None,
            thread: cx.new(|_| ThreadHeader::new("General Room", vec![])),
            profile: cx.new(|_| ProfileEditor::new(UpdateProfileBody {
                display_name: "Relay Member".into(), status_text: "Connected via GPUI".into(), bio: "Running Relay natively on Rust + GPUI.".into(),
            })),
            stats_chart: cx.new(|_| ActivityBars::new(vec![
                DayActivity { label: "Mon".into(), count: 4 }, DayActivity { label: "Tue".into(), count: 9 },
                DayActivity { label: "Wed".into(), count: 6 }, DayActivity { label: "Thu".into(), count: 12 }, DayActivity { label: "Fri".into(), count: 8 },
            ])),
            status_banner: Some("Connecting to Relay backend...".into()),
        };
        app.load_initial_data(cx);
        app
    }

    fn load_initial_data(&self, cx: &mut Context<Self>) {
        let client = self.client.clone();
        cx.spawn(async move |this, mut cx| {
            let res: Result<(Vec<ConversationDto>, Vec<UserStatDto>), String> = cx.background_executor().spawn(async move {
                let rt = tokio::runtime::Runtime::new().map_err(|e| e.to_string())?;
                rt.block_on(async { Ok((client.fetch_conversations().await?, client.fetch_stats().await.unwrap_or_default())) })
            }).await;
            let _ = this.update(&mut cx, |app, cx| {
                match res {
                    Ok((convs, stats)) => {
                        app.status_banner = None;
                        if !stats.is_empty() {
                            let days = stats.into_iter().map(|s| DayActivity { label: format!("@{}", s.handle), count: s.message_count }).collect();
                            app.stats_chart.update(cx, |c, cx| { c.set_days(days); cx.notify(); });
                        }
                        if let Some(first) = convs.first().cloned() { app.select_conversation(first, cx); }
                        app.conversations = convs;
                    }
                    Err(e) => app.status_banner = Some(format!("Could not reach {} ({e}). Start relay/backend or set RELAY_API_URL in .env.", app.client.base_url())),
                }
                cx.notify();
            });
        }).detach();
    }

    fn select_conversation(&mut self, conv: ConversationDto, cx: &mut Context<Self>) {
        let title = conv.title.clone().unwrap_or_else(|| "Direct Message".into());
        let (client, conv_id) = (self.client.clone(), conv.id.clone());
        self.active_id = Some(conv_id.clone());
        self.tab = ActiveTab::Chat;
        cx.spawn(async move |this, mut cx| {
            let fetched: Result<Vec<MessageDto>, String> = cx.background_executor().spawn(async move {
                tokio::runtime::Runtime::new().map_err(|e| e.to_string())?.block_on(client.fetch_messages(&conv_id))
            }).await;
            if let Ok(msgs) = fetched {
                let _ = this.update(&mut cx, |app, cx| app.thread.update(cx, |v, cx| { v.set_room(title, msgs); cx.notify(); }));
            }
        }).detach();
    }
}

impl Render for RelayApp {
    fn render(&mut self, _w: &mut Window, cx: &mut Context<Self>) -> impl IntoElement {
        div().flex().flex_col().size_full().bg(theme::bg_space()).text_color(theme::text_primary())
            .child(
                div().flex().justify_between().items_center().px(px(20.0)).py(px(12.0)).border_b_1().border_color(theme::border_astral()).bg(theme::surface_glass())
                    .child(div().flex().items_center().gap(px(10.0)).child(div().text_base().child("Relay Messaging (GPUI)")).child(div().text_xs().text_color(theme::text_muted()).child(self.client.base_url().to_string())))
                    .child(div().flex().gap(px(8.0)).children([(ActiveTab::Chat, "Chat", "tab-chat"), (ActiveTab::Profile, "Profile", "tab-profile"), (ActiveTab::Stats, "Stats", "tab-stats")].into_iter().map(|(tab, label, id)| {
                        div().id(id).px(px(12.0)).py(px(6.0)).rounded(px(8.0)).bg(if self.tab == tab { theme::accent_violet() } else { theme::surface_elevated() }).cursor_pointer().text_xs().child(label)
                            .on_click(cx.listener(move |this, _e, _w, cx| { this.tab = tab; cx.notify(); }))
                    }))),
            )
            .when_some(self.status_banner.clone(), |el, msg| {
                el.child(div().mx(px(20.0)).mt(px(12.0)).px(px(14.0)).py(px(10.0)).rounded(px(10.0)).border_1().border_color(theme::accent_amber()).bg(theme::surface_elevated()).text_xs().child(msg))
            })
            .child(
                div().flex().flex_1().gap(px(16.0)).p(px(20.0))
                    .child(
                        div().w(px(240.0)).flex().flex_col().gap(px(8.0)).p(px(12.0)).rounded(px(14.0)).border_1().border_color(theme::border_astral()).bg(theme::surface_glass())
                            .child(div().text_xs().text_color(theme::text_muted()).child("CONVERSATIONS"))
                            .children(self.conversations.clone().into_iter().map(|conv| {
                                let label = format!("{} ({})", conv.title.clone().unwrap_or_else(|| "Direct Message".into()), conv.member_count);
                                let active = self.active_id.as_deref() == Some(conv.id.as_str());
                                div().id(conv.id.clone()).px(px(10.0)).py(px(8.0)).rounded(px(8.0)).bg(if active { theme::accent_violet() } else { theme::surface_elevated() }).cursor_pointer().text_xs().child(label)
                                    .on_click(cx.listener(move |this, _e, _w, cx| this.select_conversation(conv.clone(), cx)))
                            })),
                    )
                    .child(div().flex_1().child(match self.tab {
                        ActiveTab::Chat => self.thread.clone().into_any_element(),
                        ActiveTab::Profile => self.profile.clone().into_any_element(),
                        ActiveTab::Stats => self.stats_chart.clone().into_any_element(),
                    })),
            )
    }
}
