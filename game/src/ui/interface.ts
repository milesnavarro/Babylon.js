import { presets, controls, type Settings } from "./settings";
import { atlas } from "./atlas";
import { biomes } from "../world/region";
import type { Walker } from "../world/walker";
import { weather, type Atmosphere } from "../render/atmosphere";
import { MeshBuilder, Vector3, Color3, type Mesh } from "@babylonjs/core";
export type Context = {
  player: Walker;
  env: Atmosphere;
  settings: Settings;
  save: { mark?: number[] };
  persist: () => void;
  dev: boolean;
};
const el = (id: string) => document.getElementById(id)!;
const close = "<button data-close>Close ×</button>";
export function interfaceFor(ctx: Context) {
  const map = atlas(ctx),
    { settings, dev } = ctx;
  function toggle(id: string) {
    const target = el(id) as HTMLDialogElement;
    const open = document.querySelector("dialog[open]") as HTMLDialogElement | null;
    open?.close();
    if (open === target) return;
    document.exitPointerLock?.();
    target.showModal();
    if (id === "atlas") map.open();
  }
  document.addEventListener("click", (e) => {
    if (e.target instanceof HTMLElement && e.target.hasAttribute("data-close"))
      e.target.closest("dialog")?.close();
  });
  el("mapButton").onclick = el("atlasButton").onclick = () => toggle("atlas");
  el("config").onclick = () => toggle("options");
  const draft = { ...settings };
  const labels = [
    "Render scale",
    "Shadow resolution",
    "Shadow distance",
    "Vegetation density",
    "Grass distance",
    "Terrain rings",
    "Terrain detail",
    "Detail normals",
    "Water quality",
    "FXAA",
    "Ambient occlusion",
    "Bloom",
    "Fog",
    "Weather particles",
    "Frame cap",
    "Ambient sound",
  ];
  function options() {
    el("options").innerHTML =
      "<small>SUNHOLD KEEP</small><h2>Graphics</h2>" +
      Object.keys(presets)
        .map((n) => '<button id="' + n + '">' + n + "</button>")
        .join(" ") +
      Object.entries(draft)
        .map(([name, value], i) => {
          const range = controls[name as keyof typeof controls];
          return (
            "<label>" +
            labels[i] +
            (range
              ? '<input id="' +
                name +
                '" type="number" min="' +
                range[0] +
                '" max="' +
                range[1] +
                '" step="' +
                range[2] +
                '" value="' +
                value +
                '">'
              : '<input type="checkbox" id="' + name + '" ' + (value ? "checked" : "") + ">") +
            "</label>"
          );
        })
        .join("") +
      '<button id="apply">Save & reload</button> ' +
      close +
      "<p>Click to look · Wheel to zoom · E to gather supplies or use the bench · Esc to release</p>";
    for (const [name, value] of Object.entries(presets))
      el(name).onclick = () => {
        Object.assign(draft, value);
        options();
      };
    el("apply").onclick = () => {
      for (const name of Object.keys(draft)) {
        const input = el(name) as HTMLInputElement;
        if (input.type === "number" && (!input.reportValidity() || input.value === "")) {
          input.focus();
          return;
        }
        Object.assign(draft, { [name]: input.type === "number" ? input.valueAsNumber : input.checked });
      }
      localStorage.setItem("quality", JSON.stringify(draft));
      location.reload();
    };
  }
  options();
  if (dev) inspector(ctx, map);
  return { ...map, toggle };
}
function inspector({ player, env }: Context, map: ReturnType<typeof atlas>) {
  const w = player.world,
    r = w.region,
    dialog = el("inspect");
  const menu = (name: string, items: string[]) =>
    "<label>" +
    name +
    '<select id="' +
    name +
    '">' +
    items.map((x) => "<option>" + x + "</option>").join("") +
    "</select></label>";
  const ranges = {
    size: [1536, 4096, 512],
    relief: [0.5, 1.5, 0.05],
    forest: [0.2, 1.5, 0.05],
    erosion: [0, 2, 0.1],
    water: [-0.5, 0.5, 0.05],
  };
  dialog.innerHTML =
    '<h2>Field inspector</h2><label>Seed<input id="seed"></label>' +
    Object.entries(ranges)
      .map(
        ([k, v]) =>
          "<label>" +
          k +
          '<input id="' +
          k +
          '" type="number" min="' +
          v[0] +
          '" max="' +
          v[1] +
          '" step="' +
          v[2] +
          '" value="' +
          r.cfg[k as keyof typeof ranges] +
          '"></label>'
      )
      .join("") +
    '<button id="regen">Regenerate</button><label>Local hour<input id="hour" type="range" min="0" max="24" step=".1"></label>' +
    menu("Weather", ["Cycle", ...weather]) +
    menu("Travel", ["Lodge", ...biomes]) +
    menu("Overlay", ["Illustrated", "Biomes", "Elevation", "Temperature", "Moisture", "Drainage"]) +
    '<button id="jump">Travel</button> <button id="fly">Fly · Space / C</button> <button id="wire">Wireframe</button> <button id="bounds">Tiles & LOD</button> <button id="contacts">Collision</button> <button id="performance">Counters</button> ' +
    close;
  const seed = el("seed") as HTMLInputElement;
  seed.value = r.cfg.seed;
  el("regen").onclick = () => {
    const values = {};
    for (const key of Object.keys(ranges)) {
      const input = el(key) as HTMLInputElement;
      if (!input.reportValidity() || input.value === "") return;
      Object.assign(values, { [key]: input.valueAsNumber });
    }
    localStorage.setItem("dev-region", JSON.stringify(values));
    const u = new URL(location.href);
    u.searchParams.set("seed", seed.value);
    location.href = u.href;
  };
  const hour = el("hour") as HTMLInputElement;
  hour.value = String(env.hours);
  hour.oninput = () => (env.hours = Number(hour.value));
  el("Weather").onchange = () => {
    env.condition = (el("Weather") as HTMLSelectElement).selectedIndex - 1;
    env.auto = env.condition < 0;
    if (env.auto) env.condition = 0;
  };
  el("Overlay").onchange = () => {
    map.make((el("Overlay") as HTMLSelectElement).value);
    (dialog as HTMLDialogElement).close();
    (el("atlas") as HTMLDialogElement).showModal();
    map.open();
  };
  const land = (x: number, z: number) => {
    player.fly = false;
    player.vy = 0;
    player.pos.set(x, r.ground(x, z), z);
    player.contacts(true);
    w.update(x, z);
  };
  el("jump").onclick = () => {
    const index = (el("Travel") as HTMLSelectElement).selectedIndex;
    const dest = index ? map.locate(index - 1) : [0, 0];
    if (dest) {
      land(dest[0], dest[1]);
      (dialog as HTMLDialogElement).close();
    } else el("jump").textContent = "No site yet";
  };
  el("fly").onclick = () => {
    if (player.fly) land(player.pos.x, player.pos.z);
    else player.fly = true;
    (dialog as HTMLDialogElement).close();
  };
  el("wire").onclick = () => (w.soil.wireframe = !w.soil.wireframe);
  el("performance").onclick = () => (el("stats").hidden = !el("stats").hidden);
  const lines: Record<string, Mesh[]> = { bounds: [], contacts: [] };
  for (const k of Object.keys(lines))
    el(k).onclick = () => {
      if (lines[k].length) {
        lines[k].splice(0).forEach((m) => m.dispose());
        return;
      }
      if (k === "bounds")
        for (const { tile: t } of w.active.values()) {
          const points: Vector3[] = [];
          for (let side = 0; side < 4; side++)
            for (let i = -32; i <= 32; i += 2) {
              const x = t.i * 64 + [i, 32, -i, -32][side],
                z = t.j * 64 + [-32, i, 32, -i][side];
              points.push(new Vector3(x, w.ground(x, z) + 0.32, z));
            }
          const m = MeshBuilder.CreateLines("tile", { points }, w.scene);
          m.color = t.step === 1 ? Color3.Green() : t.step === 2 ? Color3.Yellow() : Color3.Red();
          lines[k].push(m);
        }
      else
        for (const o of player.solids) {
          const m = MeshBuilder.CreateBox(
            "contact",
            { width: o.w * 2, height: o.top - o.base, depth: o.d * 2 },
            w.scene
          );
          m.visibility = 0.32;
          m.position.set(o.x, (o.top + o.base) / 2, o.z);
          lines[k].push(m);
        }
    };
}
