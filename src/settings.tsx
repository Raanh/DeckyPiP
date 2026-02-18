import {
  ButtonItem,
  DropdownItem,
  PanelSection,
  PanelSectionRow,
  SliderField,
  TextField,
  ToggleField,
} from "@decky/ui";
import { useEffect, useMemo, useState } from "react";
import { FaExternalLinkAlt, FaPlay, FaSave } from "react-icons/fa";

import { launchDrmOverlay, launchMpv, openDesktopUrl } from "./backend";
import { resolveActiveSettings, useGlobalState } from "./globalState";
import {
  ContentKind,
  OverlayMode,
  PIP_SIZE_MAX,
  PIP_SIZE_MIN,
  PresetPosition,
  PROVIDERS,
  addUniqueEntry,
  clamp,
  clampPipSize,
  getHostFromUrl,
  getSelectedProfileName,
  getSiteBehavior,
  normalizeUrl,
  shouldUseDrmMode,
} from "./util";

const presetOptions = [
  { label: "Top Left", data: PresetPosition.TopLeft },
  { label: "Top Right", data: PresetPosition.TopRight },
  { label: "Bottom Left", data: PresetPosition.BottomLeft },
  { label: "Bottom Right", data: PresetPosition.BottomRight },
  { label: "Center", data: PresetPosition.Center },
  { label: "Custom", data: PresetPosition.Custom },
];

const quickLinkOptions = PROVIDERS.map((provider) => ({
  label: provider.label,
  data: provider.url,
}));

const DragPad = ({
  x,
  y,
  onChange,
}: {
  x: number;
  y: number;
  onChange: (nextX: number, nextY: number) => void;
}) => {
  const update = (clientX: number, clientY: number, target: EventTarget | null) => {
    const element = target as HTMLElement | null;
    const rect = element?.getBoundingClientRect();
    if (!rect) return;

    const nextX = clamp((clientX - rect.left) / rect.width, 0, 1);
    const nextY = clamp((clientY - rect.top) / rect.height, 0, 1);
    onChange(nextX, nextY);
  };

  return (
    <div
      style={{
        position: "relative",
        width: "100%",
        height: "96px",
        border: "1px solid rgba(255,255,255,0.25)",
        borderRadius: "12px",
      }}
      onPointerDown={(event) => update(event.clientX, event.clientY, event.currentTarget)}
      onPointerMove={(event) => {
        if ((event.buttons & 1) === 0) return;
        update(event.clientX, event.clientY, event.currentTarget);
      }}
    >
      <div
        style={{
          position: "absolute",
          left: `${x * 100}%`,
          top: `${y * 100}%`,
          width: "22px",
          height: "14px",
          marginLeft: "-11px",
          marginTop: "-7px",
          borderRadius: "6px",
          background: "#1db954",
        }}
      />
    </div>
  );
};

export const Settings = () => {
  const [state, setState, patchActiveSettings] = useGlobalState();
  const settings = useMemo(() => resolveActiveSettings(state), [state]);

  const currentHost = getHostFromUrl(settings.url);
  const selectedProfileName = getSelectedProfileName(settings, currentHost);
  const currentBehavior = getSiteBehavior(settings, currentHost);

  const isDrmSource = shouldUseDrmMode(settings.url);
  const [newProfileName, setNewProfileName] = useState("");

  const [draftFitToWindow, setDraftFitToWindow] = useState(currentBehavior.fitToWindow);

  useEffect(() => {
    setDraftFitToWindow(currentBehavior.fitToWindow);
  }, [currentBehavior.fitToWindow, selectedProfileName, currentHost]);

  return (
    <PanelSection>
      <PanelSectionRow>
        <DropdownItem
          label="Quick Link"
          selectedOption={settings.url}
          rgOptions={quickLinkOptions}
          onChange={(option) =>
            patchActiveSettings((current) => ({
              ...current,
              url: option.data,
              history: addUniqueEntry(current.history, option.data),
              mode: current.mode === OverlayMode.Closed ? OverlayMode.PiP : current.mode,
            }))
          }
        />
      </PanelSectionRow>

      <PanelSectionRow>
        <ButtonItem
          label="Open / Close"
          layout="below"
          onClick={() =>
            patchActiveSettings((current) => ({
              ...current,
              mode: current.mode === OverlayMode.Closed ? OverlayMode.PiP : OverlayMode.Closed,
            }))
          }
        >
          {settings.mode === OverlayMode.Closed ? "Open PiP" : "Close PiP"}
        </ButtonItem>
      </PanelSectionRow>

      <PanelSectionRow>
        <ToggleField
          label="Expand mode"
          checked={settings.mode === OverlayMode.Expand}
          onChange={(checked) =>
            patchActiveSettings((current) => ({ ...current, mode: checked ? OverlayMode.Expand : OverlayMode.PiP }))
          }
        />
      </PanelSectionRow>

      <PanelSectionRow>
        <DropdownItem
          label="Preset"
          selectedOption={settings.preset}
          rgOptions={presetOptions}
          onChange={(option) =>
            patchActiveSettings((current) => ({ ...current, preset: option.data as PresetPosition, mode: OverlayMode.PiP }))
          }
        />
      </PanelSectionRow>

      {settings.preset === PresetPosition.Custom && (
        <PanelSectionRow>
          <DragPad
            x={settings.customX}
            y={settings.customY}
            onChange={(customX, customY) => patchActiveSettings((current) => ({ ...current, customX, customY }))}
          />
        </PanelSectionRow>
      )}

      <PanelSectionRow>
        <SliderField
          label="PiP size"
          value={settings.size}
          min={PIP_SIZE_MIN}
          max={PIP_SIZE_MAX}
          step={0.05}
          notchCount={6}
          onChange={(size) =>
            patchActiveSettings((current) => ({
              ...current,
              size: clampPipSize(size),
              mode: OverlayMode.PiP,
            }))
          }
        />
      </PanelSectionRow>

      <PanelSectionRow>
        <SliderField
          label="Overlay volume"
          value={settings.volume}
          min={0}
          max={1}
          step={0.05}
          notchCount={6}
          onChange={(volume) => patchActiveSettings((current) => ({ ...current, volume }))}
        />
      </PanelSectionRow>

      <PanelSectionRow>
        <ToggleField
          label="Fit to window"
          checked={draftFitToWindow}
          onChange={(fit) => {
            setDraftFitToWindow(fit);
            patchActiveSettings((current) => ({
              ...current,
              siteProfiles: {
                ...current.siteProfiles,
                [selectedProfileName]: {
                  ...current.siteProfiles[selectedProfileName],
                  fitToWindow: fit,
                },
              },
            }));
          }}
        />
      </PanelSectionRow>

      <PanelSectionRow>
        <DropdownItem
          label={`Site Profile (${currentHost || "unknown"})`}
          selectedOption={selectedProfileName}
          rgOptions={Object.keys(settings.siteProfiles).map((name) => ({ label: name, data: name }))}
          onChange={(option) =>
            patchActiveSettings((current) => ({
              ...current,
              siteProfileByHost: {
                ...current.siteProfileByHost,
                [currentHost]: option.data,
              },
            }))
          }
        />
      </PanelSectionRow>

      <PanelSectionRow>
        <TextField value={newProfileName} onChange={(event: any) => setNewProfileName(event.target.value)} />
      </PanelSectionRow>

      <PanelSectionRow>
        <ButtonItem
          layout="below"
          onClick={() => {
            const trimmed = newProfileName.trim();
            if (!trimmed || settings.siteProfiles[trimmed]) return;

            patchActiveSettings((current) => ({
              ...current,
              siteProfiles: {
                ...current.siteProfiles,
                [trimmed]: {
                  fitToWindow: draftFitToWindow,
                  userAgent: "",
                  customCss: "",
                },
              },
              siteProfileByHost: {
                ...current.siteProfileByHost,
                [currentHost]: trimmed,
              },
            }));

            setNewProfileName("");
          }}
        >
          Add New Profile
        </ButtonItem>
      </PanelSectionRow>

      <PanelSectionRow>
        <ButtonItem
          layout="below"
          onClick={() =>
            patchActiveSettings((current) => ({
              ...current,
              siteProfiles: {
                ...current.siteProfiles,
                [selectedProfileName]: {
                  ...current.siteProfiles[selectedProfileName],
                  fitToWindow: draftFitToWindow,
                },
              },
            }))
          }
        >
          <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
            <FaSave /> Save Site Profile
          </div>
        </ButtonItem>
      </PanelSectionRow>

      <PanelSectionRow>
        <ToggleField
          label="Enable hotkeys"
          checked={settings.hotkeysEnabled}
          onChange={(hotkeysEnabled) => patchActiveSettings((current) => ({ ...current, hotkeysEnabled }))}
        />
      </PanelSectionRow>

      <PanelSectionRow>
        <ToggleField
          label="Save per-game settings"
          checked={state.saveScope === "per-game" && state.activeGameId !== "global"}
          disabled={state.activeGameId === "global"}
          onChange={(checked) =>
            setState((current) => ({
              ...current,
              saveScope: checked ? "per-game" : "global",
            }))
          }
        />
      </PanelSectionRow>

      <PanelSectionRow>
        <ButtonItem
          layout="below"
          onClick={async () => {
            const normalized = normalizeUrl(settings.url);
            if (settings.contentKind === ContentKind.LocalFile) {
              await launchMpv(settings.localFilePath || normalized);
              return;
            }

            patchActiveSettings((current) => ({
              ...current,
              url: normalized,
              history: addUniqueEntry(current.history, normalized),
              mode: current.mode === OverlayMode.Closed ? OverlayMode.PiP : current.mode,
            }));
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
            <FaPlay /> Apply Source
          </div>
        </ButtonItem>
      </PanelSectionRow>

      {isDrmSource && (
        <>
          <PanelSectionRow>
            <ButtonItem
              layout="below"
              onClick={async () => {
                await launchDrmOverlay(settings.url);
              }}
            >
              Start DRM Mode (Chrome/Chromium)
            </ButtonItem>
          </PanelSectionRow>
          <PanelSectionRow>
            <ButtonItem
              layout="below"
              onClick={async () => {
                await openDesktopUrl(settings.url);
              }}
            >
              <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                <FaExternalLinkAlt /> Open in Desktop Mode Browser
              </div>
            </ButtonItem>
          </PanelSectionRow>
        </>
      )}
    </PanelSection>
  );
};
