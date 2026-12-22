// Semantic nebula & starlight Rgba design tokens shared across every GPUI Render view.
// Centralizing colors here mirrors CSS custom properties—re-theme the entire app from one module.
use gpui::{rgb, Rgba};

// Canvas & layered glass surface tones
pub fn bg_space() -> Rgba { rgb(0x050614) }         // Deep-space window background
pub fn surface_glass() -> Rgba { rgb(0x0f1228) }    // Primary panel/card surface
pub fn surface_elevated() -> Rgba { rgb(0x1b1f40) } // Message bubbles & inactive buttons
pub fn border_astral() -> Rgba { rgb(0x313666) }    // Subtle 1px panel dividers

// High-contrast foreground text tokens
pub fn text_primary() -> Rgba { rgb(0xf0f2ff) }     // Main body copy and headings
pub fn text_muted() -> Rgba { rgb(0xa5accf) }       // Secondary labels and timestamps

// Interactive brand & semantic status accents
pub fn accent_violet() -> Rgba { rgb(0x7c3aed) }    // Active tab, selected room, primary CTA
pub fn accent_starlight() -> Rgba { rgb(0xa78bfa) } // Sender handles and highlights
pub fn accent_emerald() -> Rgba { rgb(0x34d399) }   // Save confirmations and online dots
pub fn accent_amber() -> Rgba { rgb(0xfbbf24) }     // Connection warnings
pub fn accent_rose() -> Rgba { rgb(0xf87171) }      // Validation and network errors
