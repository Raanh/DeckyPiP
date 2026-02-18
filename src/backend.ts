export interface PluginServerAPI {
  callPluginMethod: (methodName: string, args?: Record<string, unknown>) => Promise<{ success: boolean; result?: any }>;
}

let api: PluginServerAPI | null = null;

export const setServerApi = (serverApi: PluginServerAPI | null) => {
  api = serverApi;
};

const safeCall = async (method: string, args: Record<string, unknown> = {}) => {
  if (!api) {
    return { success: false, result: { ok: false, message: "Backend not available" } };
  }

  try {
    return await api.callPluginMethod(method, args);
  } catch (error) {
    return {
      success: false,
      result: { ok: false, message: error instanceof Error ? error.message : "Unknown backend error" },
    };
  }
};

export const loadBackendState = async () => safeCall("get_state");
export const saveBackendState = async (state: unknown) => safeCall("set_state", { state });
export const launchDrmOverlay = async (url: string) => safeCall("launch_drm_browser", { url });
export const openDesktopUrl = async (url: string) => safeCall("open_desktop_url", { url });
export const launchMpv = async (pathOrUrl: string) => safeCall("launch_mpv", { source: pathOrUrl });
