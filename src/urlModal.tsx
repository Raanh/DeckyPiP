import { ButtonItem, ConfirmModal, Field, ModalRootProps, PanelSection, TextField, ToggleField } from "@decky/ui";
import { useMemo, useState } from "react";

import { modalWithState } from "./modal";
import { useGlobalState } from "./globalState";
import { ContentKind, PROVIDERS, addUniqueEntry, normalizeUrl } from "./util";

export const UrlModal = (props: ModalRootProps) => {
  const [state, , patchActiveSettings] = useGlobalState();
  const settings = useMemo(
    () => ({
      ...state.global,
      ...(state.activeGameId !== "global" ? state.perGame[state.activeGameId] : {}),
    }),
    [state],
  );

  const [url, setUrl] = useState(settings.url);
  const [localFilePath, setLocalFilePath] = useState(settings.localFilePath);
  const [asFavorite, setAsFavorite] = useState(settings.favorites.includes(settings.url));
  const [localMode, setLocalMode] = useState(settings.contentKind === ContentKind.LocalFile);

  return (
    <ConfirmModal
      {...props}
      strTitle="PiP Source"
      strDescription="Web URL for in-overlay playback, or local file through mpv (non-DRM)."
      onOK={() => {
        const normalized = normalizeUrl(url);
        patchActiveSettings((current) => {
          const nextFavorites = asFavorite
            ? addUniqueEntry(current.favorites, normalized)
            : current.favorites.filter((entry) => entry !== normalized);

          return {
            ...current,
            url: normalized,
            contentKind: localMode ? ContentKind.LocalFile : ContentKind.Web,
            localFilePath,
            history: addUniqueEntry(current.history, normalized),
            favorites: nextFavorites,
          };
        });
      }}
    >
      <PanelSection>
        <TextField value={url} onChange={(event: any) => setUrl(event.target.value)} />
        <Field label="Quick Providers">
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "6px" }}>
            {PROVIDERS.map((provider) => (
              <ButtonItem
                key={provider.label}
                layout="below"
                bottomSeparator="none"
                onClick={() => setUrl(provider.url)}
              >
                {provider.label}
              </ButtonItem>
            ))}
          </div>
        </Field>
        <ToggleField label="Save as favorite" checked={asFavorite} onChange={setAsFavorite} />
        <ToggleField label="Use local file via mpv" checked={localMode} onChange={setLocalMode} />
        {localMode && (
          <TextField value={localFilePath} onChange={(event: any) => setLocalFilePath(event.target.value)} />
        )}
      </PanelSection>
    </ConfirmModal>
  );
};

export const UrlModalWithState = modalWithState(UrlModal);
