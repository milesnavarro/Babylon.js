# Sunhold · Eldermere field notes

## Checkpoint and investigation

Local tag `sunhold-before-world` at 555beca (cursor/season-world-map-d0fd). Game is its own Vite application. Engine packages in the parent monorepo and the season concept are out of scope. Preserve the original village as an optional entry. Reuse movement conventions, interaction costs, Babylon, glTF, lighting and Vite. No original saves exist.

Cold Vite, Chromium headless 960×540, ANGLE SwiftShader Vulkan WebGL2, 2 CPU quota. No WebGPU adapter. At 15.93 s after navigation Babylon initialized. At 16.35 s the first GLB failed (unexpected magic 1868833084). All 29 Cursor asset requests returned fallback HTML. Zero gameplay frames, no valid baseline FPS or profile of the published build. One render loop, bounded dt, no obvious unbounded generation loop. Risk areas from source review only: serial GLB fetches, many cloned meshes in shadow lists, per-frame scene picking plus triangle collisions, duplicated invisible ground, per-frame grass CPU rewrite/upload, DOM writes, unbounded device resolution and two different ground surfaces. The original player collider origin also disagrees with its feet. Profile the new path independently.

## Execution plan

1. Local art and startup, renderer fallback. Keep the old game behind an explicit query.
2. Seeded regional drainage and landforms, climate, triangular terrain sampling, bounded worker tile streaming. Test data independently.
3. Slope and moisture materials, water, clustered thin instances and lightweight wind. Stage a playable meadow with real gathering, accessible home and exploration landmarks.
4. Sky, sun, weather, controls, atlas, developer instrumentation. Iterate on real browser captures and benchmark traversal. Commit locally between milestones.

## Research and choices

- [Babylon thin instances](https://doc.babylonjs.com/features/featuresDeepDive/mesh/copies/thinInstances) cull as one group. Use tile batches with immutable matrix buffers and separate distance bands. Keep gameplay colliders independent of visual quality.
- [Noise maps](https://www.redblobgames.com/maps/terrain-from-noise/) and [drainage design](https://www.redblobgames.com/x/1723-procedural-river-growing/) inform octave masks and designing a basin around connected rivers. Constrain drainage to an authored valley, accumulate catchment upstream, grade and carve channels. Prefer bounded local erosion masks over iterative hydraulic simulation. Voronoi/Delaunay cells are more useful for later political regions. Regular nested grids allow cheap exact triangle sampling.
- Reviewed [FastNoiseLite](https://github.com/Auburn/FastNoiseLite) (MIT, many native and JS variants) and [simplex-noise](https://github.com/jwagner/simplex-noise.js) (MIT, lightweight typed browser library). For a few smooth domains use integer lattice hashes and interpolated value noise without wrappers, WASM initialization or PRNG order sensitivity. Use jittered candidates with spacing and habitat rejection in place of global Poisson lists.
- [meshoptimizer](https://github.com/zeux/meshoptimizer) is MIT and supports web decoders. Small original GLB and native compressed images first. Defer KTX2, mesh decompression and Recast until profiling or agents justify the toolchain. Babylon packages pinned by the game supply shader translation locally. [Poly Haven CC0](https://polyhaven.com/license) permits local repacking.

## Implemented in this pass

The application now starts in Sunhold's meadow. Use `README.md` for entry points, development flags and controls. Local commits are recoverable from Git. The initial watercourse, meadow clearing, sightline and lodge are art-directed. A site check tests grade, adjacent construction area, supply reach, clearance and distance to the stream before placing the forester.

- `src/world/region.ts` owns versioned integer lattice hashing, uplift, warping, ridges, terraces of water level, erosion-shaped masks, moisture, temperature, fertility and continuous habitat fields. A coarse north–south catchment pass samples uplift and runoff before detailing either stream. The western branch contributes once at the confluence. Geographic layers are sampled in metres. The 64 m tile lattice uses the same diagonal on the worker and for collision. Bump VERSION before changing save-incompatible geography or resource IDs.
- `src/world/tile.ts`, `worker.ts` and `stream.ts` generate and transfer terrain, water and ecology. The worker takes one job at a time. A new movement priority list drops obsolete queued work and rejects stale results. An 18-tile data cache complements the 25/49/81/121 active tiles. Old meshes and shadow registrations are removed on eviction. A coarse backdrop uses one mesh with holes at active tiles. Nested terrain grids, skirts and simpler tree silhouettes reduce distant cost. Each clone owns its instance attributes. Sharing the clone geometry produced white triangles across the camera in initial WebGL tests.
- `src/render/` holds local WebGPU translator URLs, a WebGL fallback, PBR splatting and detail normals, low-cost far terrain, animated water normals, local rainfall and snow, procedural sky, wind, time, sound, mesh templates, house and landmarks. `scripts/` and `LAND_ASSETS.md` cover asset provenance. The hooded forester is an original Blender GLB with articulated rigid segments. The old Warrior and village art are unavailable. There is no runtime fetch from an art CDN on the main path.
- `src/world/walker.ts` runs small physics substeps with a rounded capsule footprint against nearby boxes, jump, gravity, wading, floor contact and a sampled camera boom. The map uses the same terrain fields. `src/ui/` handles map navigation, seasonal geography, settings and the development inspector. `src/main.ts` owns the single render loop, existing lodge costs, harvesting, audio gesture and versioned local saves. Only wood and stone can be collected. Other named nodes are foundations for later resource gameplay. Depletion timestamps are stored. Respawning is not enabled.
- `src/world/season.ts` models six named continents, three rival seats each, named undirected edges, whole-continent variants, day-15 eligibility and end conditions. It evaluates supplied ownership. It does not run a server, simulate wars or enforce travel kit inventory. The local atlas covers one start only.
- The prior `src/game.ts`, controller and village systems remain reachable through `village.html` and `src/village.ts`. Vite builds both pages.

## Evidence and performance

Chromium headless on Linux with two CPU cores and no hardware GPU. The renderer in the benchmark was ANGLE Mesa llvmpipe, WebGL2, Low, 960 × 540 CSS pixels, 672 × 378 internal. These are short observations of 32 consecutive frames each after travel and a brief warm-up. Neither GTX 1650 Super nor Windows nor 1080p performance has been measured. Counters are subject to software shader compilation and host contention.

| View | Mean FPS | Median ms | p95 ms | p99 ms | Frames over 250 ms | Draw calls at sample end |
|---|---:|---:|---:|---:|---:|---:|
| Meadow | 11.55 | 86 | 117 | 118 | 0 | 75 |
| Forest | 5.36 | 180 | 296 | 342 | 3 | 88 |
| Bridge | 4.30 | 198 | 637 | 781 | 10 | 82 |
| Alpine | 7.74 | 105 | 258 | 371 | 2 | 41 |
| Moving across a tile | 6.81 | 111 | 300 | 412 | 4 | 82 |
| Return to meadow | 7.88 | 115 | 177 | 314 | 1 | 75 |

Earlier Low probes measured 8.45, 4.69 and 3.76 FPS in the meadow, forest and bridge. After simplifying distant trees, near foliage and reeds, meadow submitted indices fell from 488,793 to 376,914. The bridge p95 was worse in the second sample. Large stalls are still present. These comparisons do not isolate a single cause. During an earlier SwiftShader isolation test, reading a rendered 770 × 476 frame took roughly 705 ms with plants off and 1–2 seconds in some foliage tests. This forced synchronization is a diagnostic, not gameplay FPS.

The separate fixed-step test in `tests/browser.py` simulates eight 65 m runs over the bridge, 6,320 substeps, with drawing stopped. Active tiles stayed at 25, the reuse cache at 11 on that route, returning to 158 meshes each time. The largest vertical step was 0.0994 m. This checks bounded counts, not the absence of leaks. The browser test also checks jumping, entering the house, opening the bench, harvesting, reload, custom waypoint and all seasonal seat counts. The seven Node tests cover four seeds and all three season sizes. Benchmark numbers precede the final spawn checks and removal of discarded medium-distance grass data.

## Review, limitations and next step

Chromium screenshots were captured at 1100 × 680 with a 0.84 resolution scale and otherwise Medium graphics. The camera and weather were set directly for reproducible views. These are rendered frames, not an FPS run. The 21-frame review includes the 17 requested views plus a zoomed waypoint, seasonal view, lodge bench and cascade area. Reviewing the first set led to changes to tree alpha, distant silhouettes, rock textures, haze, map labels, reeds, the overlook angle and the opening sightline. A second review verified the new palette and eliminated white instance triangles and black speckles. The chart shows 10, 7 and 4 links in the 18, 15 and 12 seat layouts respectively.

- The two-core software tests fall below the target. A forced SwiftShader WebGPU trial lost devices, and exposed overlapping bindings in a shader. Declarations now use individual locations and the renderer avoids known software WebGPU adapters. A lost device requests a fresh WebGL page. Hardware WebGPU and Ultra post effects still need validation. A production smoke test on the software adapter selected WebGL2, showed the seasonal chart and options, and moved the character with no console or request failures.
- The catchment is a constrained two-channel valley with a main lake, pond, stepped cascade, shallows and a bridge. This is not a general watershed solver. Erosion is an analytical mask. Small tributaries can disappear on coarse grids. The overview simplifies water and omits far canopy, so flight exposes the streaming radius. Tile skirts and distance changes can pop or show rock walls. Remote sites are authored anchors. Arbitrary seeds may have steep approaches or imperfect footing there.
- Vegetation uses cutouts and geometry, with a small set of reusable shapes. More canopy variants, richer understory, dedicated mine and shrine art and a skinned rig with foot IK would improve close views. The current structure collision uses proxies, not per-triangle architecture. Foliage may cross the camera. Rain and snow are camera-local. There are no splash decals, waterfall particles, simulated flooding or cascade shadow maps. Fog, a selective directional shadow map and sky fill provide atmosphere. The current water shader approximates reflections.
- The season chart is schematic. The inspector and test hooks are dev-only. Persistence covers local inventory, upgrades, markers and depletion rather than a server database, persistent player position or timed respawn. Step collision and ground sampling cover walking and small jumps. There is no swimming or climbing system.
- The original 29 missing asset responses explain this checkout's startup failure. The published village's reported zero-FPS symptom remains unverified. Reproducing it requires that deployed build or the omitted Cursor asset tree. The new region needs neither.

**Next implementation step** — Run the desktop test in the README at 1080p on the target GPU. Capture the first streamed bridge crossing and return with Chrome Performance and the inspector, split worker upload from fragment/shadow cost, and compare 16 m vegetation sub-batches against current whole-tile batches. Keep IDs and ecology stable. Test a WebGPU adapter on the same machine, then improve the distant water and cliff seams. Use a new generator version if terrain positions or harvest IDs change.

The standard Vite walk through the engine barrel was still transforming after four minutes here. The build now uses the esbuild version already used by Vite to prebundle Babylon and the glTF loader into a single engine module. The verified Vite production build took 23.77 seconds after type checking and warns about the shared 8.19 MB chunk (1.86 MB gzip). Splitting or shrinking that payload is a remaining startup optimization.
