import { Router, WindowRouter } from "@decky/ui";
import { useEffect, useMemo, useRef, useState } from "react";

import { resolveActiveSettings, useGlobalState } from "./globalState";
import { makeExpandBounds, makePipBounds } from "./geometry";
import { UIComposition, useUIComposition } from "./useUIComposition";
import {
  ContentKind,
  OverlayMode,
  PresetPosition,
  clampPipSize,
  clamp,
  getCssForSite,
  getHostFromUrl,
  getPlayableUrl,
  SCREEN_HEIGHT,
  SCREEN_WIDTH,
  getSiteBehavior,
  nextPreset,
} from "./util";

type BrowserView = {
  GetBrowser: () => BrowserInstance;
  LoadURL: (url: string) => void;
  Destroy: () => void;
};

type BrowserInstance = {
  SetVisible?: (visible: boolean) => void;
  SetBounds?: (x: number, y: number, width: number, height: number) => void;
  SetAudioVolume?: (volume: number) => void;
  SetVolume?: (volume: number) => void;
  SetAudioMuted?: (muted: boolean) => void;
  SetIgnoreInputEvents?: (ignore: boolean) => void;
  SetIgnoreMouseEvents?: (ignore: boolean) => void;
  SetAcceptsInput?: (accepts: boolean) => void;
  SetUserAgent?: (ua: string) => void;
  ExecuteJavascript?: (script: string) => void;
  RunJavascript?: (script: string) => void;
};

const callMaybe = (target: unknown, method: string, ...args: unknown[]) => {
  const fn = (target as Record<string, unknown> | undefined)?.[method];
  if (typeof fn === "function") {
    (fn as (...callArgs: unknown[]) => void)(...args);
  }
};

const runScript = (browser: BrowserInstance, script: string) => {
  if (browser.ExecuteJavascript) {
    browser.ExecuteJavascript(script);
    return;
  }
  if (browser.RunJavascript) {
    browser.RunJavascript(script);
  }
};

const Browser = () => {
  useUIComposition(UIComposition.Notification);

  const [state, , patchActiveSettings] = useGlobalState();
  const settings = resolveActiveSettings(state);

  const playableUrl = useMemo(() => getPlayableUrl(settings), [settings]);
  const host = useMemo(() => getHostFromUrl(playableUrl), [playableUrl]);
  const css = useMemo(() => getCssForSite(settings, host), [settings, host]);
  const siteBehavior = useMemo(() => getSiteBehavior(settings, host), [settings, host]);
  const viewport = useMemo(() => ({ width: SCREEN_WIDTH, height: SCREEN_HEIGHT }), []);

  const bounds = useMemo(() => {
    if (settings.mode === OverlayMode.Expand) {
      return makeExpandBounds(settings.expandSize, viewport);
    }
    return makePipBounds(
      settings.preset,
      settings.customX,
      settings.customY,
      settings.size,
      viewport,
    );
  }, [settings, viewport]);

  const [viewState] = useState<{ view: BrowserView; browser: BrowserInstance }>(() => {
    const root: (WindowRouter & { CreateBrowserView?: (name: string) => BrowserView }) | undefined =
      Router.WindowStore?.GamepadUIMainWindowInstance;

    const fallbackBrowser: BrowserInstance = {};
    const fallbackView: BrowserView = {
      GetBrowser: () => fallbackBrowser,
      LoadURL: () => undefined,
      Destroy: () => undefined,
    };

    // BrowserView is the only reliably composited web surface in Gaming Mode.
    const view = root?.CreateBrowserView ? root.CreateBrowserView("decky-pip-pro") : fallbackView;
    const browser = view.GetBrowser();
    return { view, browser };
  });

  const previousUrlRef = useRef<string>("");
  const previousCssRef = useRef<string>("");

  useEffect(() => {
    callMaybe(viewState.browser, "SetVisible", settings.mode !== OverlayMode.Closed && settings.visible);
  }, [viewState.browser, settings.mode, settings.visible]);

  useEffect(() => {
    callMaybe(viewState.browser, "SetBounds", bounds.x, bounds.y, bounds.width, bounds.height);
  }, [viewState.browser, bounds]);

  useEffect(() => {
    if (settings.mode === OverlayMode.Closed || settings.contentKind !== ContentKind.Web) return;
    if (previousUrlRef.current === playableUrl) return;

    previousUrlRef.current = playableUrl;
    viewState.view.LoadURL(playableUrl);
  }, [settings.mode, settings.contentKind, playableUrl, viewState.view]);

  useEffect(() => {
    callMaybe(viewState.browser, "SetIgnoreInputEvents", true);
    callMaybe(viewState.browser, "SetIgnoreMouseEvents", true);
    callMaybe(viewState.browser, "SetAcceptsInput", false);
  }, [viewState.browser]);

  useEffect(() => {
    const ua = siteBehavior.userAgent?.trim() ?? "";
    if (!ua) return;
    callMaybe(viewState.browser, "SetUserAgent", ua);
  }, [viewState.browser, siteBehavior]);

  useEffect(() => {
    if (settings.mode === OverlayMode.Closed) return;
    if (previousCssRef.current === css) return;

    previousCssRef.current = css;
    const escapedCss = JSON.stringify(css);
    // CSS injection is best-effort and safely no-ops when script APIs are unavailable.
    runScript(
      viewState.browser,
      `(() => {
        const state = (window.__deckyPipState = window.__deckyPipState || {});
        state.css = ${escapedCss};
        const applyCss = () => {
          const styleId = 'decky-pip-style';
          let style = document.getElementById(styleId);
          if (!style) {
            style = document.createElement('style');
            style.id = styleId;
            document.head.appendChild(style);
          }
          style.textContent = state.css;
        };
        applyCss();
        if (!state.cssTimer) {
          state.cssTimer = setInterval(applyCss, 1200);
        }
      })();`,
    );
  }, [viewState.browser, css, settings.mode]);

  useEffect(() => {
    if (settings.mode === OverlayMode.Closed) return;
    callMaybe(viewState.browser, "SetAudioVolume", clamp(settings.volume, 0, 1));
    callMaybe(viewState.browser, "SetVolume", clamp(settings.volume, 0, 1));
    callMaybe(viewState.browser, "SetAudioMuted", settings.volume <= 0);

    runScript(
      viewState.browser,
      `(() => {
        const state = (window.__deckyPipState = window.__deckyPipState || {});
        state.volume = ${clamp(settings.volume, 0, 1)};

        const collectMedia = (root) => {
          const media = [];
          if (!root || !root.querySelectorAll) return media;
          media.push(...root.querySelectorAll('video,audio'));
          root.querySelectorAll('*').forEach((el) => {
            if (el.shadowRoot) media.push(...collectMedia(el.shadowRoot));
          });
          root.querySelectorAll('iframe').forEach((frame) => {
            try {
              if (frame.contentDocument) media.push(...collectMedia(frame.contentDocument));
            } catch {}
          });
          return media;
        };

        const pinMedia = (media, desired) => {
          if (!media || typeof media.volume !== 'number') return;
          media.volume = desired;
          media.muted = desired <= 0;
          if (!media.__deckyVolumePinned) {
            media.__deckyVolumePinned = true;
            const enforce = () => {
              if (Math.abs(media.volume - state.volume) > 0.01) media.volume = state.volume;
              media.muted = state.volume <= 0;
            };
            media.addEventListener('volumechange', enforce, { passive: true });
            media.addEventListener('play', enforce, { passive: true });
            media.addEventListener('loadedmetadata', enforce, { passive: true });
          }
        };

        const applyVolume = () => {
          const desired = state.volume;
          collectMedia(document).forEach((media) => {
            pinMedia(media, desired);
          });
        };

        applyVolume();
        if (!state.volumeTimer) {
          state.volumeTimer = setInterval(applyVolume, 400);
        }
      })();`,
    );
  }, [viewState.browser, settings.volume, settings.mode]);

  useEffect(() => {
    const handle = (event: KeyboardEvent) => {
      if (!settings.hotkeysEnabled || !(event.ctrlKey && event.shiftKey)) {
        return;
      }

      if (event.code === "KeyP") {
        event.preventDefault();
        patchActiveSettings((current) => ({
          ...current,
          mode: current.mode === OverlayMode.Closed ? OverlayMode.PiP : OverlayMode.Closed,
        }));
      }

      if (event.code === "KeyO") {
        event.preventDefault();
        patchActiveSettings((current) => ({
          ...current,
          preset: current.preset === PresetPosition.Custom ? PresetPosition.TopRight : nextPreset(current.preset),
          mode: OverlayMode.PiP,
        }));
      }

      if (event.code === "Equal") {
        event.preventDefault();
        patchActiveSettings((current) => ({
          ...current,
          size: clampPipSize(current.size + 0.05),
        }));
      }

      if (event.code === "Minus") {
        event.preventDefault();
        patchActiveSettings((current) => ({
          ...current,
          size: clampPipSize(current.size - 0.05),
        }));
      }
    };

    window.addEventListener("keydown", handle);
    return () => window.removeEventListener("keydown", handle);
  }, [patchActiveSettings, settings.hotkeysEnabled]);

  useEffect(() => {
    return () => {
      viewState.view.Destroy();
    };
  }, [viewState.view]);

  return null;
};

export const PipOuter = () => {
  const [state] = useGlobalState();
  const settings = resolveActiveSettings(state);

  if (settings.mode === OverlayMode.Closed) {
    return null;
  }

  return <Browser />;
};
