# Acceptance Checklist

## Environment

- Steam Deck in Gaming Mode with Decky Loader installed.
- Plugin installed and loaded.
- Test game running (windowed/fullscreen in Gaming Mode).

## 1) YouTube PiP visibility/move/resize/no-scroll

1. Open plugin and set source to YouTube video URL.
2. Enable PiP mode and choose top-right preset.
3. Verify video appears above running game.
4. Resize via slider and hotkeys (`Ctrl+Shift++/-`) and verify updates.
5. Switch preset corners and center; verify movement.
6. Set preset to Custom and drag marker on placement pad; verify new position.
7. Enable `Fit to window` and verify no scrollbars in common YouTube layouts.

Expected:
- PiP stays visible over game.
- Move/resize controls work.
- Scrollbars are absent in typical embedded YouTube playback.

## 2) Plex Web above game

1. Set source to `https://app.plex.tv/desktop`.
2. Open PiP and start playback in Plex.
3. Toggle Interactive on/off and verify pointer capture changes.

Expected:
- Plex playback remains above game.
- Interactive mode captures input; click-through does not.

## 3) Netflix DRM mode behavior

1. Set source to `https://www.netflix.com`.
2. Press `Start DRM Mode (Chrome/Chromium)`.
3. If browser overlays successfully, verify playback in launched browser.
4. If it does not overlay, press `Open in Desktop Mode Browser`.

Expected:
- No DRM bypass behavior.
- Clear limitation handling when embedded/overlay playback is unavailable.
- One-click fallback path works.

## 4) Persistence

1. Set non-default URL, size, opacity, interactive mode, and preset.
2. Restart plugin and verify settings restored.
3. Launch another game/app id and set different values.
4. Switch back to previous game and verify per-game profile restored.

Expected:
- Global and per-game persistence works across restarts.

## 5) Local file playback (optional)

1. Enable local file mode in source modal.
2. Enter path to playable local file and apply source.

Expected:
- mpv launches for non-DRM local playback.
