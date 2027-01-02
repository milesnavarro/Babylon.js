import { Mesh, VertexData, type Scene, type Material, type ShadowGenerator } from "@babylonjs/core";
import { Region, tileIndex, tileSize, triangle } from "./region";
import { indices, type Tile, type Placement } from "./tile";
import { Nursery, canopy } from "../render/foliage";
import type { Settings } from "../ui/settings";
type Group = { tile: Tile; ground: Mesh; river?: Mesh; plants: Mesh[] };
type Job = { i: number; j: number; step: number; priority: number };
const key = (i: number, j: number) => i + "," + j;
export class Stream {
  active = new Map<string, Group>();
  worker = new Worker(new URL("./worker.ts", import.meta.url), { type: "module" });
  busy = false;
  queue: Job[] = [];
  completed = 0;
  evicted = 0;
  last = "";
  back?: Group;
  overviewPending = false;
  cache = new Map<string, Tile>();
  constructor(
    public scene: Scene,
    public region: Region,
    public distance: Material,
    public soil: Material,
    public water: Material,
    public nursery: Nursery,
    public quality: Settings,
    public depleted: Record<string, number>,
    public shadows?: ShadowGenerator
  ) {
    this.worker.postMessage({ cfg: region.cfg });
    this.worker.onerror = (e) => {
      document.querySelector("#loading")!.textContent = e.message;
      console.error(e.message);
    };
    this.worker.onmessage = ({ data: t }: { data: Tile }) => {
      this.busy = false;
      this.completed++;
      if (this.overviewPending) {
        this.overviewPending = false;
        this.back = this.create(t, true);
        this.cut();
        this.next();
        return;
      }
      if (this.queue.some((j) => j.i === t.i && j.j === t.j && j.step === t.step)) this.attach(t);
      this.next();
    };
    scene.onDisposeObservable.add(() => this.worker.terminate());
  }
  update(x: number, z: number, dx = 0, dz = 0) {
    const i = tileIndex(x),
      j = tileIndex(z),
      id = key(i, j);
    if (this.last === id) return;
    const previous = this.last;
    this.last = id;
    for (const k of [previous, id]) {
      const g = this.active.get(k);
      if (g) this.refresh(g);
    }
    const { rings, detail } = this.quality;
    this.queue = [];
    for (let a = -rings; a <= rings; a++)
      for (let b = -rings; b <= rings; b++) {
        const d = Math.max(Math.abs(a), Math.abs(b));
        const step = d <= 1 ? 1 : d <= detail ? 2 : this.quality.rings === 2 ? 8 : 4;
        this.queue.push({ i: i + a, j: j + b, step, priority: d * 10 + Math.hypot(a - dx * 0.35, b - dz * 0.35) });
      }
    this.queue.sort((a, b) => a.priority - b.priority);
    for (const [k, g] of this.active)
      if (Math.max(Math.abs(g.tile.i - i), Math.abs(g.tile.j - j)) > rings) {
        this.remove(g);
        this.active.delete(k);
        this.evicted++;
      }
    this.cut();
    this.next();
  }
  private next() {
    if (this.busy) return;
    const job = this.queue.find((j) => this.active.get(key(j.i, j.j))?.tile.step !== j.step);
    if (!this.back && this.completed >= 2) {
      this.busy = true;
      this.overviewPending = true;
      this.worker.postMessage({
        i: 0,
        j: 0,
        span: this.region.cfg.size + 512,
        step: this.quality.rings === 2 ? 32 : 16,
      });
      return;
    }
    if (!job) return;
    this.busy = true;
    const id = key(job.i, job.j) + ":" + job.step;
    const cached = this.cache.get(id);
    if (cached) {
      this.cache.delete(id);
      requestAnimationFrame(() => {
        this.busy = false;
        if (this.queue.includes(job)) this.attach(cached);
        this.next();
      });
    } else this.worker.postMessage(job);
  }
  private attach(t: Tile) {
    const id = key(t.i, t.j),
      old = this.active.get(id);
    if (old) this.remove(old);
    this.active.set(id, this.create(t, false));
    this.cut();
  }
  private remove(g: Group) {
    this.clearPlants(g);
    g.ground.dispose();
    g.river?.dispose();
    this.cache.set(key(g.tile.i, g.tile.j) + ":" + g.tile.step, g.tile);
    if (this.cache.size > 18) this.cache.delete(this.cache.keys().next().value!);
  }
  private clearPlants(g: Group) {
    for (const p of g.plants) {
      this.shadows?.removeShadowCaster(p);
      p.dispose();
    }
  }
  refresh(g: Group) {
    this.clearPlants(g);
    g.plants = this.nursery.plant(
      g.tile,
      this.quality.density,
      this.depleted,
      this.last === key(g.tile.i, g.tile.j),
      this.quality.grass
    );
    for (const p of g.plants)
      if (g.tile.step === 1 && canopy.includes(p.name)) this.shadows?.addShadowCaster(p, false);
  }
  // The regional overview shares the same lattice. Remove the cells covered
  // by streamed tiles and hide changes in grid spacing with downward skirts.
  private cellIds: string[] = [];
  private cut() {
    if (!this.back) return;
    const { tile: t, ground } = this.back;
    const faces: number[] = [];
    for (let a = t.count; a < t.count * t.count; a++) {
      if (a % t.count === 0) continue;
      const id = (this.cellIds[a] ??= key(
        tileIndex(t.positions[a * 3] - t.step / 2),
        tileIndex(t.positions[a * 3 + 2] - t.step / 2)
      ));
      if (!this.active.has(id)) faces.push(a - t.count - 1, a - t.count, a - 1, a - 1, a - t.count, a);
    }
    ground.setIndices(faces);
  }
  private create(t: Tile, overview: boolean) {
    const mesh = new Mesh(overview ? "Greywall" : "heath", this.scene),
      vd = new VertexData();
    vd.positions = t.positions;
    vd.normals = t.normals;
    vd.colors = t.colors;
    vd.uvs = t.uv;
    vd.indices = indices(t.count);
    if (!overview) {
      const c = t.count,
        edge: number[] = [];
      for (let j = 0; j < c - 1; j++) edge.push(j);
      for (let j = 0; j < c - 1; j++) edge.push(j * c + c - 1);
      for (let j = 0; j < c - 1; j++) edge.push(c * c - 1 - j);
      for (let j = 0; j < c - 1; j++) edge.push((c - 1 - j) * c);
      const extend = (arr: Float32Array, n: number) => {
        const out = new Float32Array(arr.length + edge.length * n);
        out.set(arr);
        edge.forEach((a, b) => {
          out.set(arr.subarray(n * a, n * a + n), arr.length + b * n);
          if (arr === t.positions) out[arr.length + b * n + 1] -= t.step * 4;
        });
        return out;
      };
      vd.positions = extend(t.positions, 3);
      vd.normals = extend(t.normals, 3);
      vd.colors = extend(t.colors, 4);
      vd.uvs = extend(t.uv, 2);
      const face = Array.from(vd.indices);
      edge.forEach((a, b) => {
        const d = (b + 1) % edge.length;
        face.push(a, edge[d], c * c + b, c * c + b, edge[d], c * c + d);
      });
      vd.indices = face;
    }
    vd.applyToMesh(mesh);
    mesh.material = overview ? this.distance : this.soil;
    mesh.isPickable = false;
    mesh.receiveShadows = !overview && t.step === 1;
    mesh.freezeWorldMatrix();
    const g: Group = { tile: t, ground: mesh, plants: [] };
    if (!overview && t.wet.length) {
      const w = new Mesh("brook", this.scene),
        data = new VertexData();
      data.positions = t.water;
      data.uvs = t.depth;
      data.indices = t.wet;
      data.applyToMesh(w);
      w.material = this.water;
      w.isPickable = false;
      w.freezeWorldMatrix();
      g.river = w;
    }
    if (!overview) this.refresh(g);
    return g;
  }
  at(x: number, z: number) {
    return this.active.get(key(tileIndex(x), tileIndex(z)));
  }
  ground(x: number, z: number) {
    const t = this.at(x, z)?.tile;
    if (!t) return this.region.ground(x, z);
    const u = (x - (t.i - 0.5) * tileSize) / t.step,
      v = (z - (t.j - 0.5) * tileSize) / t.step;
    const a = Math.floor(v) * t.count + Math.floor(u);
    const h = (n: number) => t.positions[3 * n + 1];
    return triangle(h(a), h(a + 1), h(a + t.count), h(a + t.count + 1), u % 1, v % 1);
  }
  nearby(x: number, z: number, radius: number) {
    const items: Placement[] = [];
    for (let i = tileIndex(x - radius); i <= tileIndex(x + radius); i++)
      for (let j = tileIndex(z - radius); j <= tileIndex(z + radius); j++) {
        const g = this.active.get(key(i, j));
        if (!g) continue;
        for (const p of g.tile.objects) {
          if (p.id && Math.abs(p.x - x) < radius && Math.abs(p.z - z) < radius && !this.depleted[p.id])
            items.push(p);
        }
      }
    return items;
  }
}
