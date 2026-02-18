import { StateManager } from "cotton-box";
import { useContext, createContext } from "react";
import { useStateValue } from "cotton-box-react";

import { DEFAULT_SETTINGS, PersistedState, RuntimeSettings } from "./util";

export type SaveScope = "global" | "per-game";

export interface State {
  activeGameId: string;
  saveScope: SaveScope;
  backendAvailable: boolean;
  platformWarning: string;
  global: RuntimeSettings;
  perGame: Record<string, Partial<RuntimeSettings>>;
}

export const defaultPersistedState: PersistedState = {
  version: 1,
  global: DEFAULT_SETTINGS,
  perGame: {},
};

export const defaultState: State = {
  activeGameId: "global",
  saveScope: "global",
  backendAvailable: false,
  platformWarning: "",
  global: DEFAULT_SETTINGS,
  perGame: {},
};

export const GlobalContext = createContext(new StateManager<State>(defaultState));

export const resolveActiveSettings = (state: State): RuntimeSettings => {
  const merged: RuntimeSettings = {
    ...state.global,
    ...(state.activeGameId !== "global" ? state.perGame[state.activeGameId] : {}),
  };

  return {
    ...DEFAULT_SETTINGS,
    ...merged,
    history: merged.history ?? [],
    favorites: merged.favorites ?? [],
    siteProfiles:
      merged.siteProfiles ??
      (merged as any).siteBehavior ?? {
        default: {
          fitToWindow: false,
          userAgent: "",
          customCss: "",
        },
      },
    siteProfileByHost: merged.siteProfileByHost ?? {},
  };
};

export const useGlobalState = () => {
  const context = useContext(GlobalContext);
  const state = useStateValue(context);

  const setState = (setter: (state: State) => State) => {
    context.set(setter(context.get()));
  };

  const patchActiveSettings = (setter: (settings: RuntimeSettings) => RuntimeSettings) => {
    setState((previous) => {
      const currentSettings = resolveActiveSettings(previous);
      const nextSettings = setter(currentSettings);
      if (previous.saveScope === "per-game" && previous.activeGameId !== "global") {
        return {
          ...previous,
          perGame: {
            ...previous.perGame,
            [previous.activeGameId]: {
              ...previous.perGame[previous.activeGameId],
              ...nextSettings,
            },
          },
        };
      }

      return {
        ...previous,
        global: {
          ...previous.global,
          ...nextSettings,
        },
      };
    });
  };

  return [state, setState, patchActiveSettings, context] as [
    State,
    (setter: (state: State) => State) => void,
    (setter: (settings: RuntimeSettings) => RuntimeSettings) => void,
    StateManager<State>,
  ];
};
