export const SCREEN_WIDTH = 1280;
export const SCREEN_HEIGHT = 800;

export enum OverlayMode {
  Closed = "closed",
  PiP = "pip",
  Expand = "expand",
}

export enum PresetPosition {
  TopLeft = "top-left",
  TopRight = "top-right",
  BottomLeft = "bottom-left",
  BottomRight = "bottom-right",
  Center = "center",
  Custom = "custom",
}

export enum ContentKind {
  Web = "web",
  LocalFile = "local-file",
}

export interface SiteBehavior {
  fitToWindow: boolean;
  userAgent: string;
  customCss: string;
}

export interface RuntimeSettings {
  mode: OverlayMode;
  visible: boolean;
  interactive: boolean;
  opacity: number;
  roundedCorners: boolean;
  preset: PresetPosition;
  customX: number;
  customY: number;
  size: number;
  expandSize: number;
  url: string;
  history: string[];
  favorites: string[];
  contentKind: ContentKind;
  localFilePath: string;
  volume: number;
  hotkeysEnabled: boolean;
  showLimitations: boolean;
  siteProfiles: Record<string, SiteBehavior>;
  siteProfileByHost: Record<string, string>;
}

export interface PersistedState {
  version: number;
  global: RuntimeSettings;
  perGame: Record<string, Partial<RuntimeSettings>>;
}

export const PROVIDERS: Array<{ label: string; url: string; drm: boolean }> = [
  { label: "Google", url: "https://www.google.com", drm: false },
  { label: "YouTube", url: "https://www.youtube.com", drm: false },
  { label: "Plex", url: "https://app.plex.tv/desktop", drm: false },
  { label: "Twitch", url: "https://www.twitch.tv", drm: false },
  { label: "Netflix", url: "https://www.netflix.com", drm: true },
];
export const PIP_SIZE_MIN = 0.1;
export const PIP_SIZE_MAX = 0.45;
export const clampPipSize = (size: number) => clamp(size, PIP_SIZE_MIN, PIP_SIZE_MAX);

export const DEFAULT_SETTINGS: RuntimeSettings = {
  mode: OverlayMode.Closed,
  visible: true,
  interactive: false,
  opacity: 1,
  roundedCorners: true,
  preset: PresetPosition.TopRight,
  customX: 0.7,
  customY: 0.05,
  size: 0.36,
  expandSize: 0.78,
  url: "https://www.youtube.com",
  history: [],
  favorites: [],
  contentKind: ContentKind.Web,
  localFilePath: "",
  volume: 1,
  hotkeysEnabled: true,
  showLimitations: true,
  siteProfiles: {
    default: {
      fitToWindow: false,
      userAgent: "",
      customCss: "",
    },
    youtube: {
      fitToWindow: true,
      userAgent: "",
      customCss: "",
    },
  },
  siteProfileByHost: {
    "youtube.com": "youtube",
    "www.youtube.com": "youtube",
    "m.youtube.com": "youtube",
    "youtu.be": "youtube",
    "app.plex.tv": "default",
    "www.twitch.tv": "default",
    "netflix.com": "default",
    "www.netflix.com": "default",
  },
};

const YOUTUBE_HOSTS = ["youtube.com", "www.youtube.com", "m.youtube.com", "youtu.be"];
const DRM_HOSTS = ["netflix.com"];

export const clamp = (value: number, min: number, max: number) =>
  Math.max(min, Math.min(max, value));

export const normalizeUrl = (value: string) => {
  const trimmed = value.trim();
  if (!trimmed) return DEFAULT_SETTINGS.url;
  if (/^https?:\/\//i.test(trimmed)) return trimmed;
  return `https://${trimmed}`;
};

export const getHostFromUrl = (url: string) => {
  try {
    return new URL(normalizeUrl(url)).hostname.toLowerCase();
  } catch {
    return "";
  }
};

const normalizeYouTubeUrl = (rawUrl: string) => {
  let parsed: URL;
  try {
    parsed = new URL(normalizeUrl(rawUrl));
  } catch {
    return rawUrl;
  }

  const host = parsed.hostname.toLowerCase();
  const isYouTube = YOUTUBE_HOSTS.some((youtubeHost) => host.endsWith(youtubeHost));
  if (!isYouTube) return parsed.toString();

  let videoId = "";
  if (host === "youtu.be") {
    videoId = parsed.pathname.slice(1);
  } else if (parsed.pathname === "/watch") {
    videoId = parsed.searchParams.get("v") ?? "";
  } else if (parsed.pathname.startsWith("/shorts/")) {
    videoId = parsed.pathname.split("/")[2] ?? "";
  } else if (parsed.pathname.startsWith("/embed/")) {
    videoId = parsed.pathname.split("/")[2] ?? "";
  }

  if (!videoId) return "https://www.youtube.com";

  const embed = new URL(`https://www.youtube.com/embed/${videoId}`);
  embed.searchParams.set("autoplay", "1");
  embed.searchParams.set("playsinline", "1");
  embed.searchParams.set("rel", "0");
  embed.searchParams.set("modestbranding", "1");
  return embed.toString();
};

export const shouldUseDrmMode = (url: string) => {
  const host = getHostFromUrl(url);
  return DRM_HOSTS.some((drmHost) => host.endsWith(drmHost));
};

export const getSiteBehavior = (settings: RuntimeSettings, host: string): SiteBehavior => {
  const selectedProfileName = settings.siteProfileByHost[host] ?? "default";
  const profile = settings.siteProfiles[selectedProfileName] ?? settings.siteProfiles.default;
  return profile ?? {
    fitToWindow: false,
    userAgent: "",
    customCss: "",
  };
};

export const getPlayableUrl = (settings: RuntimeSettings) => {
  const normalized = normalizeUrl(settings.url);
  const host = getHostFromUrl(normalized);
  const behavior = getSiteBehavior(settings, host);

  if (behavior.fitToWindow) {
    return normalizeYouTubeUrl(normalized);
  }

  return normalized;
};

export const getCssForSite = (settings: RuntimeSettings, host: string) => {
  const behavior = getSiteBehavior(settings, host);
  const opacity = clamp(settings.opacity, 0.5, 1);
  const base = [
    "html, body { margin: 0 !important; padding: 0 !important; overflow: hidden !important; background: #000 !important; }",
    "*::-webkit-scrollbar { width: 0 !important; height: 0 !important; }",
    `html, body, video, canvas { opacity: ${opacity} !important; }`,
  ];

  if (settings.roundedCorners) {
    base.push(
      "html, body, video, canvas { border-radius: 16px !important; overflow: hidden !important; }",
      "video, canvas { clip-path: inset(0 round 16px) !important; }",
    );
  }

  if (behavior.fitToWindow && host.includes("youtube")) {
    base.push(
      "#player, #movie_player, .html5-video-container, video { width: 100vw !important; height: 100vh !important; object-fit: contain !important; }",
      "ytd-app, #content { max-width: 100vw !important; overflow: hidden !important; }",
    );
  }

  if (behavior.customCss.trim()) {
    base.push(behavior.customCss.trim());
  }

  return base.join("\n");
};

export const getSelectedProfileName = (settings: RuntimeSettings, host: string) =>
  settings.siteProfileByHost[host] ?? "default";

export const getCurrentGameId = () => {
  const anyWindow = window as Window & {
    App?: {
      GetCurrentGameID?: () => number;
      m_currentAppID?: number;
      m_unCurrentRunningAppID?: number;
    };
    SteamClient?: {
      Apps?: {
        GetRunningApps?: () => Array<{ appid: number; gameid?: string }>;
      };
    };
  };

  const app = anyWindow.App;
  const fromApp = app?.GetCurrentGameID?.() ?? app?.m_currentAppID ?? app?.m_unCurrentRunningAppID;
  if (fromApp && fromApp > 0) {
    return String(fromApp);
  }

  const runningApps = anyWindow.SteamClient?.Apps?.GetRunningApps?.() ?? [];
  const firstGame = runningApps.find((entry) => entry.appid > 0);
  if (firstGame) {
    return String(firstGame.appid);
  }

  return "global";
};

export const addUniqueEntry = (items: string[], next: string) => {
  const normalized = normalizeUrl(next);
  const filtered = items.filter((item) => item !== normalized);
  return [normalized, ...filtered].slice(0, 20);
};

export const getPresetOrder = (): PresetPosition[] => [
  PresetPosition.TopLeft,
  PresetPosition.TopRight,
  PresetPosition.BottomRight,
  PresetPosition.BottomLeft,
  PresetPosition.Center,
];

export const nextPreset = (current: PresetPosition) => {
  const order = getPresetOrder();
  const index = order.indexOf(current);
  if (index < 0) return PresetPosition.TopRight;
  return order[(index + 1) % order.length];
};
