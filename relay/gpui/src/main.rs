// Native desktop entrypoint connecting GPUI (https://gpui.rs/) directly to a Relay backend
mod api;
mod app;
mod components;
mod search;
mod theme;
mod waveform;

use api::RelayClient;
use app::RelayApp;
use gpui::{px, size, App, AppContext, Application, Bounds, WindowBounds, WindowOptions};

fn main() {
    // 1) Load RELAY_API_URL and optional RELAY_SESSION_COOKIE from gpui/.env when present
    let _ = dotenvy::dotenv();
    let client = RelayClient::from_env().expect("Invalid Relay GPUI configuration");

    // 2) Boot GPUI's native GPU event loop (Metal on macOS, Vulkan on Linux, DirectX on Windows)
    Application::new().run(move |cx: &mut App| {
        // Center a 1060x700 desktop window on the active display
        let bounds = Bounds::centered(None, size(px(1060.0), px(700.0)), cx);
        let options = WindowOptions {
            window_bounds: Some(WindowBounds::Windowed(bounds)),
            ..Default::default()
        };

        // 3) Open the native OS window and allocate RelayApp inside GPUI's Entity arena
        cx.open_window(options, |_window, cx| {
            cx.new(|cx| RelayApp::new(client.clone(), cx))
        })
        .expect("Failed to open Relay GPUI window");

        // Bring the native window to the foreground immediately on launch
        cx.activate(true);
    });
}
