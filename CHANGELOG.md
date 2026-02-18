# Changelog

## 1.0.0 - 2026-02-18

- MVP stable release.

## 0.1.8 - 2026-02-18

- Removed website zoom feature completely (UI, runtime logic, schema, and persisted zoom nonce).
- Removed Apply Zoom CTA and all webview zoom API calls.

## 0.1.7 - 2026-02-18

- Added explicit `Apply Zoom` CTA that forces webview reload with zoom token.
- Reworked zoom load flow so zoom apply can be retriggered deterministically.
- Added additional browser-level audio mute/volume fallback calls.

## 0.1.6 - 2026-02-18

- Removed Present Display setting and cleaned up associated sizing/profile code paths.
- Reworked overlay volume with stronger enforcement: browser-level volume calls plus frequent media pinning and iframe/shadow scanning.
- Reworked website zoom to apply immediately when changed and added extra browser-level zoom API fallbacks.
- Unified PiP size limits independent of display profile to avoid oversized PiP defaults.

## 0.1.5 - 2026-02-18

- Improved website zoom behavior with browser-level zoom APIs (`SetZoomFactor`/`SetZoomLevel`) and retained CSS fallback.
- Added display-aware PiP size limits so 4K profiles do not default to oversized PiP windows.
- Applied dynamic PiP size clamping when changing display profile and via resize hotkeys.

## 0.1.4 - 2026-02-18

- Added "Add New Profile" flow for site profiles.
- Removed non-working custom-link option from Quick Link dropdown.
- Added Google quick link provider.

## 0.1.3 - 2026-02-18

- Removed opacity control from settings UI.
- Removed rounded corners option from settings UI.
- Added explicit "Save Site Profile" CTA for site profile changes.
- Added "Present Display" dropdown (Steam Deck, 1440p monitor, TV 4K) to position sizing behavior.
- Added custom quick-link flow in Quick Link dropdown that reveals an input field.

## 0.1.2 - 2026-02-18

- Reworked website zoom application with explicit runtime DOM style updates and stronger CSS fallback.
- Added browser-level opacity call (`SetOpacity`) plus runtime filter/opacity reinjection.
- Removed Plex HTPC mode support from UI/runtime profile shape.
- Removed interactive capture option from settings and defaulted overlay to click-through behavior.
- Simplified profile section by removing profile text inputs and bottom profile action CTAs.
- Moved Website Zoom directly below Overlay Volume in the settings panel.

## 0.1.1 - 2026-02-18

- Reworked source selection: removed source URL input and moved quick links to a top dropdown.
- Replaced bottom provider CTAs with provider dropdown flow.
- Added named site profile system with select/add/save/load behavior per host.
- Added per-profile website zoom control for PiP (useful for YouTube sizing).
- Improved CSS/volume application reliability with persistent reinjection and timer-based updates.
- Expanded rounded-corner and opacity application to include video/canvas surfaces.
- Added Plex HTPC best-effort profile option via user-agent behavior.

## 0.1.0 - 2026-02-18

- Initial semantic-versioned release of the upgraded Decky PiP plugin.
- Added PiP/Expand overlay modes with presets and custom drag placement.
- Added interactive vs click-through behavior, opacity, rounded corners, and hotkeys.
- Added URL history/favorites and quick providers (YouTube, Plex, Twitch, Netflix).
- Added site profile controls (fit-to-window, custom CSS, user-agent override).
- Added YouTube fit/no-scroll handling.
- Added backend persistence and per-game/global profile support.
- Added DRM mode launcher for Widevine-capable browsers with fallback messaging.
- Added optional local file playback via mpv.
- Added acceptance checklist and backend smoke test artifacts.
