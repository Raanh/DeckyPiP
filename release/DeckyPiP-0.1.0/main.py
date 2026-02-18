import json
import os
import shlex
import subprocess
from pathlib import Path
from typing import Any, Dict

import decky


class Plugin:
    settings_path: Path

    async def _main(self):
        settings_dir = Path(decky.DECKY_PLUGIN_SETTINGS_DIR)
        settings_dir.mkdir(parents=True, exist_ok=True)
        self.settings_path = settings_dir / "pip_state.json"

    async def _unload(self):
        return

    def _load(self) -> Dict[str, Any]:
        if not self.settings_path.exists():
            return {"version": 1, "global": {}, "perGame": {}}

        try:
            return json.loads(self.settings_path.read_text(encoding="utf-8"))
        except Exception as error:  # noqa: BLE001
            decky.logger.warning(f"Failed to read state file: {error}")
            return {"version": 1, "global": {}, "perGame": {}}

    def _save(self, state: Dict[str, Any]) -> None:
        self.settings_path.write_text(json.dumps(state), encoding="utf-8")

    async def get_state(self):
        return {"ok": True, "state": self._load()}

    async def set_state(self, state):
        if not isinstance(state, dict):
            return {"ok": False, "message": "state must be an object"}

        try:
            self._save(state)
            return {"ok": True}
        except Exception as error:  # noqa: BLE001
            decky.logger.error(f"Failed to persist state: {error}")
            return {"ok": False, "message": str(error)}

    def _run(self, cmd, env=None):
        try:
            subprocess.Popen(
                cmd,
                stdout=subprocess.DEVNULL,
                stderr=subprocess.DEVNULL,
                env=env,
                start_new_session=True,
            )
            return True
        except Exception as error:  # noqa: BLE001
            decky.logger.error(f"Failed launching command {shlex.join(cmd)}: {error}")
            return False

    async def launch_drm_browser(self, url: str):
        if not isinstance(url, str) or not url.strip():
            return {"ok": False, "message": "Missing url"}

        normalized_url = url.strip()
        # Gamescope overlay hint; if unsupported we still provide graceful fallback.
        env = os.environ.copy()
        env["GAMESCOPE_EXTERNAL_OVERLAY"] = "1"

        candidates = [
            [
                "flatpak",
                "run",
                "--branch=stable",
                "--command=google-chrome",
                "com.google.Chrome",
                "--new-window",
                normalized_url,
            ],
            [
                "flatpak",
                "run",
                "--branch=stable",
                "org.chromium.Chromium",
                "--new-window",
                normalized_url,
            ],
            ["chromium", "--new-window", normalized_url],
            ["google-chrome", "--new-window", normalized_url],
        ]

        for candidate in candidates:
            if self._run(candidate, env=env):
                return {
                    "ok": True,
                    "message": "Launched DRM browser. Overlay behavior depends on gamescope support on your SteamOS build.",
                    "command": candidate,
                }

        return {
            "ok": False,
            "message": "No Widevine-capable browser launch command worked. Use Desktop Mode and open Chrome/Chromium manually.",
        }

    async def open_desktop_url(self, url: str):
        if not isinstance(url, str) or not url.strip():
            return {"ok": False, "message": "Missing url"}

        if self._run(["xdg-open", url.strip()]):
            return {"ok": True}

        return {"ok": False, "message": "Unable to open URL with xdg-open"}

    async def launch_mpv(self, source: str):
        if not isinstance(source, str) or not source.strip():
            return {"ok": False, "message": "Missing local file path or URL"}

        env = os.environ.copy()
        env["GAMESCOPE_EXTERNAL_OVERLAY"] = "1"

        candidates = [
            ["mpv", "--force-window=yes", "--ontop", source.strip()],
            [
                "flatpak",
                "run",
                "io.mpv.Mpv",
                "--force-window=yes",
                "--ontop",
                source.strip(),
            ],
        ]

        for candidate in candidates:
            if self._run(candidate, env=env):
                return {"ok": True, "message": "mpv launched"}

        return {"ok": False, "message": "Unable to launch mpv. Install mpv or io.mpv.Mpv flatpak."}
