import { FaTv } from "react-icons/fa";
import merge from "lodash/merge";
import { StateManager } from "cotton-box";
import { quickAccessMenuClasses } from "@decky/ui";
import { definePlugin, routerHook } from "@decky/api";

import { loadBackendState, saveBackendState, setServerApi } from "./backend";
import { GlobalContext, State, defaultPersistedState, defaultState } from "./globalState";
import { PipOuter } from "./pip";
import { Settings } from "./settings";
import { getCurrentGameId } from "./util";

export default definePlugin((serverApi?: any) => {
  setServerApi(serverApi ?? null);

  const cached = JSON.parse(localStorage.getItem("decky-pip-pro") ?? "{}");
  const merged = merge({}, defaultState, {
    global: defaultPersistedState.global,
    perGame: defaultPersistedState.perGame,
  }, cached) as State;

  const state = new StateManager<State>({
    ...merged,
    backendAvailable: Boolean(serverApi),
    activeGameId: getCurrentGameId(),
  });

  state.watch((next) => {
    localStorage.setItem(
      "decky-pip-pro",
      JSON.stringify({
        global: next.global,
        perGame: next.perGame,
        saveScope: next.saveScope,
      }),
    );

    void saveBackendState({
      version: 1,
      global: next.global,
      perGame: next.perGame,
    });
  });

  void loadBackendState().then((response) => {
    if (!response.success || !response.result?.state) {
      return;
    }

    state.set({
      ...state.get(),
      global: {
        ...state.get().global,
        ...response.result.state.global,
      },
      perGame: {
        ...state.get().perGame,
        ...(response.result.state.perGame ?? {}),
      },
    });
  });

  const gamePoll = window.setInterval(() => {
    const appId = getCurrentGameId();
    const current = state.get();
    if (current.activeGameId !== appId) {
      state.set({
        ...current,
        activeGameId: appId,
        saveScope: appId === "global" ? "global" : current.saveScope,
      });
    }
  }, 2000);

  routerHook.addGlobalComponent("DeckyPiPOverlay", () => (
    <GlobalContext.Provider value={state}>
      <PipOuter />
    </GlobalContext.Provider>
  ));

  return {
    name: "Decky PiP",
    titleView: <div className={quickAccessMenuClasses.Title}>Decky PiP</div>,
    icon: <FaTv />,
    content: (
      <GlobalContext.Provider value={state}>
        <Settings />
      </GlobalContext.Provider>
    ),
    onDismount() {
      window.clearInterval(gamePoll);
      routerHook.removeGlobalComponent("DeckyPiPOverlay");
      setServerApi(null);
    },
  };
});
