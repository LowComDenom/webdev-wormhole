// Root GPUI Render view wiring sidebar rooms, Chat/Profile/Stats views, and deployed Relay API calls
use crate::api::{ConversationDto, MessageDto, RelayClient, UpdateProfileBody, UserStatDto};
use crate::components::activity_bars::{ActivityBars, DayActivity};
use crate::components::profile_editor::ProfileEditor;
use crate::components::thread_header::ThreadHeader;
use crate::theme;
use gpui::{div, prelude::*, px, AppContext, Context, Entity, IntoElement, Window};

#[derive(Clone, Copy, PartialEq, Eq)]
enum ActiveTab {
    Chat,
    Profile,
    Stats,
}

pub struct RelayApp {
    client: RelayClient,
    tab: ActiveTab,
    conversations: Vec<ConversationDto>,
    active_id: Option<String>,
    thread: Entity<ThreadHeader>,
    profile: Entity<ProfileEditor>,
    stats_chart: Entity<ActivityBars>,
    status_banner: Option<String>,
}

impl RelayApp {
    pub fn new(client: RelayClient, cx: &mut Context<Self>) -> Self {
        let thread = cx.new(|_| ThreadHeader::new("General Room", vec![]));
        let profile = cx.new(|_| {
            ProfileEditor::new(UpdateProfileBody {
                display_name: "Relay Member".to_string(),
                status_text: "Connected via GPUI".to_string(),
                bio: "Running Relay natively on Rust + GPUI.".to_string(),
            })
        });
        let stats_chart = cx.new(|_| {
            ActivityBars::new(vec![
                DayActivity { label: "Mon".into(), count: 4 },
                DayActivity { label: "Tue".into(), count: 9 },
                DayActivity { label: "Wed".into(), count: 6 },
                DayActivity { label: "Thu".into(), count: 12 },
                DayActivity { label: "Fri".into(), count: 8 },
            ])
        });

        let app = Self {
            client,
            tab: ActiveTab::Chat,
            conversations: vec![],
            active_id: None,
            thread,
            profile,
            stats_chart,
            status_banner: Some("Connecting to Relay backend...".to_string()),
        };

        app.load_initial_data(cx);
        app
    }

    fn load_initial_data(&self, cx: &mut Context<Self>) {
        let client = self.client.clone();
        cx.spawn(async move |this, mut cx| {
            let result: Result<(Vec<ConversationDto>, Vec<UserStatDto>), String> = cx
                .background_executor()
                .spawn(async move {
                    let rt = tokio::runtime::Runtime::new().map_err(|e| e.to_string())?;
                    rt.block_on(async {
                        let convs = client.fetch_conversations().await?;
                        let stats = client.fetch_stats().await.unwrap_or_default();
                        Ok((convs, stats))
                    })
                })
                .await;

            let _ = this.update(&mut cx, |app, cx| {
                match result {
                    Ok((convs, stats)) => {
                        app.status_banner = None;
                        if !stats.is_empty() {
                            let chart_data = stats
                                .into_iter()
                                .map(|s| DayActivity {
                                    label: format!("@{}", s.handle),
                                    count: s.message_count,
                                })
                                .collect();
                            app.stats_chart.update(cx, |chart, cx| {
                                chart.set_days(chart_data);
                                cx.notify();
                            });
                        }
                        if let Some(first) = convs.first().cloned() {
                            app.active_id = Some(first.id.clone());
                            app.select_conversation(first, cx);
                        }
                        app.conversations = convs;
                    }
                    Err(err) => {
                        app.status_banner = Some(format!(
                            "Could not reach {} ({err}). Start relay/backend or set RELAY_API_URL in .env.",
                            app.client.base_url()
                        ));
                    }
                }
                cx.notify();
            });
        })
        .detach();
    }

    fn select_conversation(&mut self, conv: ConversationDto, cx: &mut Context<Self>) {
        let title = conv
            .title
            .clone()
            .unwrap_or_else(|| "Direct Message".to_string());
        let client = self.client.clone();
        let conv_id = conv.id.clone();
        self.active_id = Some(conv_id.clone());
        self.tab = ActiveTab::Chat;

        cx.spawn(async move |this, mut cx| {
            let fetched: Result<Vec<MessageDto>, String> = cx
                .background_executor()
                .spawn(async move {
                    let rt = tokio::runtime::Runtime::new().map_err(|e| e.to_string())?;
                    rt.block_on(client.fetch_messages(&conv_id))
                })
                .await;

            if let Ok(messages) = fetched {
                let _ = this.update(&mut cx, |app, cx| {
                    app.thread.update(cx, |view, cx| {
                        view.set_room(title, messages);
                        cx.notify();
                    });
                });
            }
        })
        .detach();
    }
}

impl Render for RelayApp {
    fn render(&mut self, _window: &mut Window, cx: &mut Context<Self>) -> impl IntoElement {
        let backend_label = self.client.base_url().to_string();

        div()
            .flex()
            .flex_col()
            .size_full()
            .bg(theme::bg_space())
            .text_color(theme::text_primary())
            // Top bar with Relay brand & Chat/Profile/Stats tab switcher
            .child(
                div()
                    .flex()
                    .justify_between()
                    .items_center()
                    .px(px(20.0))
                    .py(px(12.0))
                    .border_b_1()
                    .border_color(theme::border_astral())
                    .bg(theme::surface_glass())
                    .child(
                        div()
                            .flex()
                            .items_center()
                            .gap(px(10.0))
                            .child(div().text_base().child("Relay Messaging (GPUI)"))
                            .child(div().text_xs().text_color(theme::text_muted()).child(backend_label)),
                    )
                    .child(
                        div()
                            .flex()
                            .gap(px(8.0))
                            .children([
                                (ActiveTab::Chat, "Chat", "tab-chat"),
                                (ActiveTab::Profile, "Profile", "tab-profile"),
                                (ActiveTab::Stats, "Stats", "tab-stats"),
                            ]
                            .into_iter()
                            .map(|(tab, label, id)| {
                                let active = self.tab == tab;
                                div()
                                    .id(id)
                                    .px(px(12.0))
                                    .py(px(6.0))
                                    .rounded(px(8.0))
                                    .bg(if active {
                                        theme::accent_violet()
                                    } else {
                                        theme::surface_elevated()
                                    })
                                    .cursor_pointer()
                                    .text_xs()
                                    .child(label)
                                    .on_click(cx.listener(move |this, _evt, _win, cx| {
                                        this.tab = tab;
                                        cx.notify();
                                    }))
                            })),
                    ),
            )
            // Optional status/error banner when backend isn't reachable yet
            .when_some(self.status_banner.clone(), |el, msg| {
                el.child(
                    div()
                        .mx(px(20.0))
                        .mt(px(12.0))
                        .px(px(14.0))
                        .py(px(10.0))
                        .rounded(px(10.0))
                        .border_1()
                        .border_color(theme::accent_amber())
                        .bg(theme::surface_elevated())
                        .text_xs()
                        .child(msg),
                )
            })
            // Main workspace split: conversations sidebar + active view
            .child(
                div()
                    .flex()
                    .flex_1()
                    .gap(px(16.0))
                    .p(px(20.0))
                    .child(
                        div()
                            .w(px(240.0))
                            .flex()
                            .flex_col()
                            .gap(px(8.0))
                            .p(px(12.0))
                            .rounded(px(14.0))
                            .border_1()
                            .border_color(theme::border_astral())
                            .bg(theme::surface_glass())
                            .child(div().text_xs().text_color(theme::text_muted()).child("CONVERSATIONS"))
                            .children(self.conversations.clone().into_iter().map(|conv| {
                                let label = format!(
                                    "{} ({})",
                                    conv.title.clone().unwrap_or_else(|| "Direct Message".into()),
                                    conv.member_count
                                );
                                let is_active = self.active_id.as_deref() == Some(conv.id.as_str());
                                let conv_id = conv.id.clone();
                                div()
                                    .id(conv_id)
                                    .px(px(10.0))
                                    .py(px(8.0))
                                    .rounded(px(8.0))
                                    .bg(if is_active {
                                        theme::accent_violet()
                                    } else {
                                        theme::surface_elevated()
                                    })
                                    .cursor_pointer()
                                    .text_xs()
                                    .child(label)
                                    .on_click(cx.listener(move |this, _evt, _win, cx| {
                                        this.select_conversation(conv.clone(), cx);
                                    }))
                            })),
                    )
                    .child(
                        div().flex_1().child(match self.tab {
                            ActiveTab::Chat => self.thread.clone().into_any_element(),
                            ActiveTab::Profile => self.profile.clone().into_any_element(),
                            ActiveTab::Stats => self.stats_chart.clone().into_any_element(),
                        }),
                    ),
            )
    }
}
