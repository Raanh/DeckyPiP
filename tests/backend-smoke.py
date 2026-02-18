#!/usr/bin/env python3
"""Manual smoke test for backend helper methods.
Run on Steam Deck with Decky environment variables available.
"""

from main import Plugin
import asyncio


async def run():
    plugin = Plugin()
    await plugin._main()

    print(await plugin.get_state())
    print(await plugin.set_state({"version": 1, "global": {}, "perGame": {}}))
    print(await plugin.launch_drm_browser("https://www.netflix.com"))


if __name__ == "__main__":
    asyncio.run(run())
