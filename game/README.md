# Sunhold Keep

Explore the 2,048 m × 2,048 m Sunhold region of Eldermere. The game starts at the meadow beside a small lodge with empty stores. Follow the road north across the stream to Beacon Tor. The other continents appear on the seasonal map only.

## Run locally

From `game/` with Node 22.18+ and npm, run `npm install` then `npm start`. Open http://127.0.0.1:5173/. The default game uses only packaged assets. Use `npm run build` and `npm run preview` for a production check.

- Move with WASD. Hold Shift to run. Jump with Space. Click to capture the mouse or drag to look. Scroll to zoom. Esc releases the mouse.
- Approach timber, trees or stone and press E to gather. Enter the lodge and use E at the rear workbench to upgrade. Other deposits are survey markers for future crafting.
- Press M to open the local map. Drag to pan, scroll to zoom, click to place a waypoint. Switch to **Seasonal world** to see the three rival seats per continent, numbered crossings and 12, 15 or 18 player layouts. These are rule previews. No server or matchmaking runs here.
- Press O for graphics and sound. Choose a preset or tune individual values, then save and reload. Low is selected on recognized software renderers. Hardware acceleration is recommended.
- Append `?seed=Birch` to start a separate world or `?webgl` to force WebGL. Harvest state, stores, upgrades and waypoint persist in browser storage per generator version, configuration and seed. You return to the lodge on reload.
- In development only, open `/?dev` and press F3. The inspector offers travel, map layers, counter display, time, weather, generation controls, geometry overlays and flight (Space rises, C descends). Tiles and collision overlays are snapshots. Toggle again to refresh after moving.

## Tests and continuation

`node --test tests/*.mjs` exercises geography and seasonal rules. Run `python tests/browser.py` with Python Playwright, Chromium and a running dev server. Set `SUNHOLD_URL` to the server root with a trailing slash if the port differs. The test uses a fresh browser profile. On Linux the default test flags request ANGLE GL EGL. Always check the printed renderer before interpreting timings.

See [work log](WORLD_BUILDING_PROGRESS.md), [runtime assets](LAND_ASSETS.md), [season rules](../season-map/season-rules.md) and [seasonal geography](../season-map/WORLD_MAP.md).

## Original village

The prior prototype remains at `/village.html` with its controls and building interactions. Restore the original untracked `game/public/__cursor/assets/` tree to run that separate mode. It needs the old GLBs, maps and HDR file described in [ASSETS.md](ASSETS.md). The default meadow works independently.

### GTX desktop check

To measure a physical Windows machine, run Vite first. Install Python Playwright and use installed Chrome with hardware acceleration enabled. From a second PowerShell in the game folder run the following.

```powershell
$env:SUNHOLD_DESKTOP = "1"
python tests/browser.py
```

Keep Chrome in the foreground. This requests a 1920 × 1080 viewport, fresh defaults (Medium on hardware), forced WebGL2, and 600 frames per location. Confirm the renderer and dimensions printed on the first line. This uses the development build and active diagnostics. It is a repeatable comparison, not a release certification.
