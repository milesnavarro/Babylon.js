import "./land.css";
import { Ambience } from "./render/ambience";
import {
  Engine,
  Scene,
  UniversalCamera,
  Vector3,
  DefaultRenderingPipeline,
  SSAO2RenderingPipeline,
  SceneInstrumentation,
  EngineInstrumentation,
} from "@babylonjs/core";
import { renderer } from "./render/engine";
import { Atmosphere } from "./render/atmosphere";
import { terrain, water, foliage } from "./render/surfaces";
import { places } from "./render/places";
import { Nursery } from "./render/foliage";
import { Stream } from "./world/stream";
import { forester, Walker } from "./world/walker";
import { Region, defaults, biomes, VERSION, clamp } from "./world/region";
import { presets, type Settings } from "./ui/settings";
import { interfaceFor } from "./ui/interface";

const el = (id: string) => document.getElementById(id)!;
const search = new URLSearchParams(location.search);
const dev = search.has("dev") && import.meta.env.DEV;
const config = {
  ...defaults,
  ...(dev ? JSON.parse(localStorage.getItem("dev-region") || "{}") : {}),
  seed: search.get("seed") || defaults.seed,
};
const region = new Region(config);
const slot = "sunhold:" + VERSION + ":" + JSON.stringify(config);
const save: { wood: number; stone: number; level: number; taken: Record<string, number>; mark?: number[] } =
  JSON.parse(localStorage.getItem(slot) || "null") ?? { wood: 0, stone: 0, level: 1, taken: {} };
const persist = () => localStorage.setItem(slot, JSON.stringify(save));

async function main() {
  const engine = await renderer(el("game-canvas") as HTMLCanvasElement, search.has("webgl"));
  const canvas = engine.getRenderingCanvas()!;
  const software = /swiftshader|llvmpipe/i.test(engine instanceof Engine ? engine.getGlInfo().renderer : "");
  const settings: Settings = {
    ...(software ? presets.Low : presets.Medium),
    ...JSON.parse(localStorage.getItem("quality") || "{}"),
  };
  engine.setHardwareScalingLevel(1 / settings.resolution);
  const scene = new Scene(engine),
    cam = new UniversalCamera("Explorer", new Vector3(0, 3, -5), scene);
  scene.skipPointerMovePicking = true;
  cam.minZ = 0.064;
  cam.maxZ = 3400;
  cam.fov = 0.97;
  cam.inputs.clear();
  if (settings.aa || settings.post) {
    const pipe = new DefaultRenderingPipeline("Film", false, scene, [cam]);
    pipe.fxaaEnabled = settings.aa;
    pipe.bloomWeight = 0.1;
    pipe.bloomEnabled = settings.post;
  }
  if (settings.ao && SSAO2RenderingPipeline.IsSupported) {
    const ao = new SSAO2RenderingPipeline("Contact", scene, 0.5, [cam]);
    ao.radius = 1.6;
    ao.totalStrength = 0.54;
    ao.samples = 8;
  }
  const env = new Atmosphere(scene, settings, region);
  const ground = terrain(scene, !!settings.texture),
    river = water(scene, settings.water);
  const leaves = foliage(scene, 0),
    grass = foliage(scene, settings.grass);
  const nursery = new Nursery(scene, leaves.m, grass.m);
  const stream = new Stream(
    scene,
    region,
    env.distance,
    ground,
    river,
    nursery,
    settings,
    save.taken,
    env.shadows
  );
  stream.update(0, 0);
  const cabin = places(scene, region, env.shadows),
    player = new Walker(stream, cabin.blocks);
  const model = await forester(scene);
  for (const mesh of model.root.getChildMeshes()) env.shadows?.addShadowCaster(mesh, false);
  const pos = player.pos;
  const hud = () => {
    cabin.level(save.level);
    el("stash").innerHTML =
      '<svg viewBox="0 0 24 24"><path d="M12 1 5 11h3L3 18h7v5h4v-5h7l-5-7h3Z"/></svg>' +
      save.wood +
      ' <svg viewBox="0 0 24 24"><path d="m1 16 6-10 9-2 7 11-4 5H5zm7-9-4 8 6-1 5-8zm4 8 6 3 3-3-5-8z" fill-rule="evenodd"/></svg>' +
      save.stone;
  };
  hud();
  const ui = interfaceFor({ player, env, settings, save, persist, dev });
  const keys = new Set<string>();
  const ambience = new Ambience();
  if (settings.ambience) {
    canvas.addEventListener("pointerdown", () => ambience.start(), { once: true });
    window.addEventListener("keydown", () => ambience.start(), { once: true });
  }
  let jump = false,
    drag = false,
    message = "",
    until = 0;
  const dialog = () => document.querySelector("dialog[open]") as HTMLDialogElement | null;
  const bench = el("bench") as HTMLDialogElement;
  function upgrade() {
    const cost = [
      [24, 16],
      [40, 28],
    ][save.level - 1];
    const ready = cost && save.wood >= cost[0] && save.stone >= cost[1];
    bench.innerHTML =
      "<small>CRAFTING BENCH</small><h2>Timber Lodge · " +
      save.level +
      "</h2>" +
      (cost
        ? "<p>Add " +
          (save.level === 1 ? "a covered woodshed" : "a stone apron") +
          " for " +
          cost[0] +
          " wood and " +
          cost[1] +
          ' stone.</p><button id="raise" ' +
          (ready ? "" : "disabled") +
          ">Upgrade</button> "
        : "<p>Fully upgraded</p>") +
      "<button data-close>Close</button>";
    if (ready)
      el("raise").onclick = () => {
        save.wood -= cost[0];
        save.stone -= cost[1];
        save.level++;
        hud();
        persist();
        upgrade();
      };
    if (!bench.open) bench.showModal();
    document.exitPointerLock?.();
  }
  function interact(use = false) {
    const home = Math.hypot(pos.x + 7, pos.z - 11.5) < 2.18;
    let best = 2.64,
      found;
    for (const p of stream.nearby(pos.x, pos.z, 3)) {
      const d = Math.hypot(p.x - pos.x, p.z - pos.z, p.y - pos.y);
      if (d < best && p.resource) {
        best = d;
        found = p;
      }
    }
    if (use && home) {
      upgrade();
      return;
    }
    const resource = found?.resource;
    if (use && found && (resource === "wood" || resource === "stone")) {
      const n = resource === "wood" ? 18 : 14;
      save[resource] += n;
      save.taken[found.id] = Date.now();
      persist();
      hud();
      stream.refresh(stream.at(found.x, found.z)!);
      player.contacts(true);
      message = "+" + n + " " + resource;
      until = performance.now() + 1600;
    }
    const prompt =
      performance.now() < until
        ? message
        : home
          ? "E   ·   Crafting bench"
          : resource === "wood" || resource === "stone"
            ? "E   ·   Gather " + resource
            : resource || (player.wet ? "Wading" : "");
    if (el("hint").textContent !== prompt) el("hint").textContent = prompt;
  }
  window.addEventListener("keydown", (e) => {
    if (e.target instanceof HTMLInputElement || e.target instanceof HTMLSelectElement) return;
    if (e.repeat) return;
    if (e.code === "KeyM") {
      ui.toggle("atlas");
      return;
    }
    if (e.code === "KeyO") {
      ui.toggle("options");
      return;
    }
    if (dev && e.code === "F3") {
      e.preventDefault();
      ui.toggle("inspect");
      return;
    }
    if (dialog()) return;
    keys.add(e.code);
    if (e.code === "Space") {
      e.preventDefault();
      jump = true;
    }
    if (e.code === "KeyE") interact(true);
  });
  window.addEventListener("keyup", (e) => keys.delete(e.code));
  window.addEventListener("blur", () => {
    keys.clear();
    drag = false;
  });
  canvas.onmousedown = () => {
    drag = true;
  };
  window.addEventListener("mouseup", () => (drag = false));
  canvas.onclick = () => canvas.requestPointerLock?.()?.catch(() => {});
  window.addEventListener("mousemove", (e) => {
    if (dialog() || (!drag && document.pointerLockElement !== canvas)) return;
    player.yaw += clamp(e.movementX, -80, 80) * 0.0035;
    player.pitch = clamp(player.pitch + e.movementY * 0.003, -0.64, 1.5);
  });
  canvas.onwheel = (e) => (player.distance = clamp(player.distance + e.deltaY * 0.009, 2, 12));
  const stats = dev ? new SceneInstrumentation(scene) : null,
    gpu = dev ? new EngineInstrumentation(engine) : null;
  if (gpu && engine.getCaps().timerQuery) gpu.captureGPUFrameTime = true;
  let last = 0,
    nextUI = 0,
    ready = false,
    frames = 0,
    cpu = 0;
  const samples: number[] = [];
  const down = (key: string) => Number(keys.has(key));
  function frame() {
    const now = performance.now(),
      elapsed = now - last;
    if (elapsed < 1000 / settings.limit - 1) return;
    last = now;
    if (!stream.at(pos.x, pos.z)) {
      stream.update(pos.x, pos.z);
      return;
    }
    if (dialog()) {
      keys.clear();
      jump = false;
      if (ready && dialog()?.id === "atlas") {
        if (now > nextUI) {
          ui.draw();
          nextUI = now + 180;
        }
        return;
      }
    }
    const dt = Math.min(0.1, elapsed / 1000);
    const f = down("KeyW") - down("KeyS"),
      right = down("KeyD") - down("KeyA");
    const speed = right || f ? (down("ShiftLeft") || down("ShiftRight") ? 7.4 : 4.6) : 0;
    if (speed) player.heading = player.yaw + Math.atan2(right, f);
    const dx = Math.sin(player.heading),
      dz = Math.cos(player.heading);
    stream.update(pos.x, pos.z, dx, dz);
    const steps = Math.ceil(dt * 80);
    for (let i = 0; i < steps; i++)
      player.step(dt / steps, dx * speed, dz * speed, jump && i === 0, down("Space") - down("KeyC"));
    jump = false;
    model.pose(pos, player.heading, dt, speed, !player.grounded);
    model.root.setEnabled(player.camera(cam));
    env.tick(dt, cam.position, river, ground, [leaves.wind, grass.wind]);
    if (now > nextUI) {
      nextUI = now + 165;
      interact();
      ui.draw();
      const habitat = region.sample(pos.x, pos.z);
      ambience.adjust(habitat.bank, env.cloud, env.rain, env.hours);
      el("where").textContent = biomes[habitat.biome];
      el("bearing").textContent = ["N", "NE", "E", "SE", "S", "SW", "W", "NW"][
        ((Math.round((player.yaw * 4) / Math.PI) % 8) + 8) % 8
      ];
      if (dev) {
        const mem = (performance as Performance & { memory?: { usedJSHeapSize: number } }).memory;
        const duration = gpu?.gpuFrameTimeCounter.current;
        el("stats").textContent = [
          engine.getClassName() + " · " + engine.getFps().toFixed(1) + " fps · " + elapsed.toFixed(1) + " ms",
          "Render submit " +
            cpu.toFixed(1) +
            " ms · GPU " +
            (duration ? (duration / 1e6).toFixed(1) + " ms" : "n/a"),
          stats?.drawCallsCounter.current +
            " draws · " +
            scene.getActiveMeshes().length +
            " active · " +
            Math.round(scene.getActiveIndices() / 3) +
            " tris",
          stream.active.size +
            " tiles · " +
            stream.queue.filter((j) => stream.at(j.i * 64, j.j * 64)?.tile.step !== j.step).length +
            " queued · worker " +
            (stream.busy ? "busy" : "idle"),
          "Heap " +
            (mem ? (mem.usedJSHeapSize / 1048576).toFixed(1) + " MiB" : "n/a") +
            " · " +
            pos
              .asArray()
              .map((x) => x.toFixed(1))
              .join(", "),
        ].join("\n");
      }
    }
    scene.render();
    cpu = performance.now() - now;
    frames++;
    if (ready) {
      samples.push(elapsed);
      if (samples.length > 1200) samples.splice(0, 300);
    }
    if (!ready && stream.back && frames > 3 && scene.isReady()) {
      ready = true;
      el("loading").remove();
      canvas.focus();
    }
  }
  if (dev)
    Object.assign(window, {
      land: { player, env, stream, scene, engine, ui, samples, save, stats, cam, interact, frame },
    });
  window.addEventListener("resize", () => engine.resize());
  engine.runRenderLoop(frame);
}
main().catch((e) => {
  el("loading").textContent = "Couldn’t enter Eldermere. " + e.message;
  console.error(e);
});
