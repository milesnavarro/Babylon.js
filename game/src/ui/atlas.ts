import { coastlines } from "./coasts";
import { season } from "../world/season";
import { clamp, road, sites } from "../world/region";
import type { Context } from "./interface";
const get = (id: string) => document.getElementById(id)!;
export function atlas({ player, save, persist }: Context) {
  const stream = player.world,
    r = stream.region,
    size = r.cfg.size;
  const mini = get("mini") as HTMLCanvasElement,
    chart = get("chart") as HTMLCanvasElement,
    modal = get("atlas") as HTMLDialogElement;
  const image = document.createElement("canvas");
  let panX = 0,
    panZ = 0,
    zoom = 2.12,
    layer = "Illustrated",
    count = 6 as 4 | 5 | 6,
    global = false;
  let worker: Worker | undefined,
    jumps: number[][] = [];
  function make(next: string) {
    layer = next;
    worker?.terminate();
    worker = new Worker(new URL("../world/atlas.worker.ts", import.meta.url), { type: "module" });
    worker.onmessage = ({ data }) => {
      jumps = data.jumps;
      image.width = image.height = data.n;
      image.getContext("2d")!.putImageData(new ImageData(data.pixels, data.n, data.n), 0, 0);
      worker?.terminate();
      draw();
    };
    worker.postMessage({ cfg: r.cfg, layer });
  }
  make(layer);
  function bounds() {
    const unit = (Math.min(chart.width, chart.height) / size) * zoom;
    return { unit, x: chart.width / 2 - panX * unit, z: chart.height / 2 + panZ * unit };
  }
  function paint(c: HTMLCanvasElement, small: boolean) {
    const ctx = c.getContext("2d")!,
      w = c.width,
      h = c.height,
      p = player.pos;
    const unit = small ? 2 : bounds().unit,
      cx = small ? w / 2 - p.x * unit : bounds().x,
      cz = small ? h / 2 + p.z * unit : bounds().z;
    const X = (x: number) => cx + x * unit,
      Z = (z: number) => cz - z * unit;
    ctx.fillStyle = "#223939";
    ctx.fillRect(0, 0, w, h);
    ctx.drawImage(image, X(-r.half), Z(r.half), size * unit, size * unit);
    ctx.save();
    ctx.beginPath();
    ctx.rect(X(-r.half), Z(r.half), size * unit, size * unit);
    ctx.clip();
    if (!small) {
      ctx.strokeStyle = "#453b2633";
      ctx.lineWidth = 1;
      ctx.beginPath();
      for (let i = -r.half; i <= r.half; i += 256) {
        ctx.moveTo(X(i), 0);
        ctx.lineTo(X(i), h);
        ctx.moveTo(0, Z(i));
        ctx.lineTo(w, Z(i));
      }
      ctx.stroke();
    }
    ctx.strokeStyle = "#32718b";
    ctx.lineJoin = "round";
    ctx.lineWidth = Math.max(2, 4 * unit);
    for (const west of [false, true]) {
      ctx.beginPath();
      for (let z = west ? -112 : -r.half; z <= r.half; z += 8) {
        const water = r.waterAt(0, z),
          x = west ? water.west : water.center;

        ctx.lineTo(X(x), Z(z));
      }
      ctx.stroke();
    }
    ctx.beginPath();
    for (let z = -58; z <= 152; z++) ctx.lineTo(X(road(z)), Z(z));
    ctx.strokeStyle = "#95532e";
    ctx.lineWidth = Math.max(1.5, 2.2 * unit);
    ctx.stroke();
    ctx.textAlign = "center";
    ctx.font = "bold 15px Georgia";
    ctx.lineWidth = 3;
    for (const t of sites) {
      if (!small && zoom < 5 && t.kind === "bridge") continue;
      const x = X(t.x),
        y = Z(t.z);
      ctx.fillStyle = "#563422";
      ctx.strokeStyle = "#f9e7ba";
      ctx.strokeRect(x - 4, y - 4, 8, 8);
      ctx.fillRect(x - 4, y - 4, 8, 8);
      if (!small && (zoom > 1.65 || t.kind !== "home")) {
        const textY = y + (t.kind === "home" ? 26 : -10);
        const textX = x + (t.kind === "home" ? -36 : t.kind === "ruin" ? 18 : 0);
        ctx.strokeText(t.name, textX, textY);
        ctx.fillText(t.name, textX, textY);
      }
    }
    if (!small) {
      ctx.font = "italic 21px Georgia";
      ctx.fillStyle = "#30332dd9";
      ctx.fillText("G r e y w a l l", X(-340), Z(666));
      ctx.fillText("Alder Mere", X(74), Z(-466));
    }
    if (save.mark) {
      const [x, z] = save.mark;
      ctx.fillStyle = "#9a2816";
      ctx.fillRect(X(x), Z(z) - 24, 3, 25);
      ctx.fillRect(X(x), Z(z) - 23, 17, 11);
    }
    ctx.save();
    ctx.translate(X(p.x), Z(p.z));
    ctx.rotate(player.yaw);
    ctx.fillStyle = "#a83922";
    ctx.strokeStyle = "#fff3c7";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(0, -14);
    ctx.lineTo(9, 10);
    ctx.lineTo(0, 6);
    ctx.lineTo(-9, 10);
    ctx.closePath();
    ctx.stroke();
    ctx.fill();
    ctx.restore();
    ctx.restore();
    ctx.font = small ? "bold 25px Georgia" : "bold 19px Georgia";
    ctx.fillStyle = "#fff2cc";
    ctx.strokeStyle = "#493826";
    ctx.lineWidth = 3;
    ctx.strokeText("N", w / 2, 29);
    ctx.fillText("N", w / 2, 29);
  }
  const panel = document.createElement("div");
  panel.id = "season";
  modal.prepend(panel);
  const swap = document.createElement("button");
  swap.textContent = "Seasonal world";
  get("clear").before(swap);
  function renderSeason() {
    const model = season(count);
    panel.innerHTML =
      '<div class="isles">' +
      coastlines(model) +
      "</div>" +
      "<aside><small>MONTHLY WORLD</small><h2>" +
      model.lands.length +
      ' continents</h2><select aria-label="Season size">' +
      [6, 5, 4]
        .map(
          (n) => "<option " + (n === count ? "selected" : "") + ' value="' + n + '">' + n * 3 + " players</option>"
        )
        .join("") +
      "</select><p>One player per seat. Three rivals compete on each continent for days 1–14. From day 15, kingdoms holding all three seats can cross a named border with the required kit.</p><p>Unify the world to win before the month ends.</p>" +
      model.edges
        .map(
          ([a, b, t, n], i) =>
            "<div><b>" + (i + 1) + " · " + n + "</b> · " + t + "<br>" + a + " ↔ " + b + "</div>"
        )
        .join("") +
      "</aside>";
    panel.querySelector("select")!.onchange = (e) => {
      count = Number((e.target as HTMLSelectElement).value) as typeof count;
      renderSeason();
    };
  }
  function view(world: boolean) {
    global = world;
    panel.hidden = !world;
    chart.hidden = world;
    modal.classList.toggle("seasonal", world);
    swap.textContent = world ? "Local map" : "Seasonal world";
    modal.querySelector("section h2")!.textContent = world ? "Sunhold Keep" : "Eldermere";
    if (world) renderSeason();
    else draw();
  }
  swap.onclick = () => view(!global);
  panel.hidden = true;
  function draw() {
    paint(mini, true);
    if (!modal.open || global) return;
    if (chart.width !== chart.clientWidth) chart.width = chart.clientWidth;
    if (chart.height !== chart.clientHeight) chart.height = chart.clientHeight;
    paint(chart, false);
    get("coords").textContent =
      Math.round(player.pos.x) +
      " E · " +
      Math.round(player.pos.z) +
      " N" +
      (save.mark
        ? " · " + Math.round(Math.hypot(player.pos.x - save.mark[0], player.pos.z - save.mark[1])) + " m"
        : "");
  }
  let drag = false,
    moved = 0;
  chart.onpointerdown = (e) => {
    drag = true;
    moved = 0;
    chart.setPointerCapture(e.pointerId);
  };
  chart.onpointermove = (e) => {
    if (!drag) return;
    const { unit } = bounds();
    moved += Math.hypot(e.movementX, e.movementY);
    panX = clamp(panX - e.movementX / unit, -r.half, r.half);
    panZ = clamp(panZ + e.movementY / unit, -r.half, r.half);
    draw();
  };
  chart.onpointerup = (e) => {
    drag = false;
    if (moved > 4) return;
    const { x, z, unit } = bounds(),
      a = (e.offsetX - x) / unit,
      b = (z - e.offsetY) / unit;
    if (Math.max(Math.abs(a), Math.abs(b)) <= r.half) {
      save.mark = [a, b];
      persist();
      draw();
    }
  };
  chart.onwheel = (e) => {
    e.preventDefault();
    const { unit } = bounds();
    zoom = clamp(zoom * Math.exp(-e.deltaY * 0.002), 1, 24);
    const delta = 1 / unit - 1 / bounds().unit;
    panX = clamp(panX + (e.offsetX - chart.width / 2) * delta, -r.half, r.half);
    panZ = clamp(panZ - (e.offsetY - chart.height / 2) * delta, -r.half, r.half);
    draw();
  };
  get("clear").onclick = () => {
    delete save.mark;
    persist();
    draw();
  };
  return { draw, make, open: () => view(false), locate: (i: number) => jumps[i] };
}
