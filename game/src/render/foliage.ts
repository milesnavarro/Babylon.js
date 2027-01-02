import { Vector3 as V, Mesh, Matrix, Quaternion, type Scene, type Material } from "@babylonjs/core";
import { surface } from "./surfaces";
import { Shape, random } from "./geometry";
import type { Placement, Tile } from "../world/tile";
import { triangle, tileSize } from "../world/region";
export const canopy = ["oak", "pine", "birch", "willow"];
function tree(kind: string, far: boolean, cheap: boolean) {
  const sh = new Shape(),
    rand = random(kind.charCodeAt(0)),
    pine = kind === "pine",
    birch = kind === "birch",
    willow = kind === "willow";
  const height = pine ? 15 : birch ? 11 : 9,
    bark = birch ? 0xe0d6b8 : 0x60412d,
    r = birch ? 0.19 : 0.32;
  if (far) {
    const w = pine ? 3.6 : birch ? 3 : 5.4;
    sh.limb(new V(0, -0.84, 0), new V(0, height * 0.68, 0), 0.32, 0.1, bark, 3);
    for (let i = 0; i < (cheap ? 2 : 3); i++) {
      const d = new V(Math.cos(i * (cheap ? 1.57 : 1.047)) * w, 0, Math.sin(i * (cheap ? 1.57 : 1.047)) * w);
      const a = new V(0, pine ? 0.6 : height * 0.23, 0),
        b = new V(0, height * 1.18, 0);
      sh.face(
        a.subtract(d),
        a.add(d),
        b.add(d),
        b.subtract(d),
        pine ? 0x36583c : birch ? 0x929d39 : 0x648338,
        pine ? 2 : 1
      );
    }
    return sh;
  }
  const trunk = (t: number) => new V(Math.sin(t * 4) * t * 0.52, t * height, t * 0.3);
  sh.limb(trunk(-0.062), trunk(0.46), r * 1.22, r * 0.66, bark, 9);
  sh.limb(trunk(0.46), trunk(1), r * 0.72, 0.035, bark, 6);
  for (let i = 0; i < 6; i++) {
    sh.limb(new V(0, 0.62, 0), new V(Math.sin(i * 2.4), -0.13, Math.cos(i * 2.4)), r * 0.63, 0.027, bark, 4);
  }
  const branches = cheap ? 10 : pine ? 24 : 15;
  for (let j = 0; j < branches; j++) {
    const t = j / branches,
      a = j * 2.4 + rand() * 0.48,
      axis = new V(Math.cos(a), 0, Math.sin(a));
    const at = trunk((pine ? 0.15 : 0.32) + t * (pine ? 0.85 : 0.63));
    const radius =
      (pine ? 3 * (1 - t * 0.85) : (birch ? 1.87 : 3.74) * Math.sin(1.14 + t * 1.93)) * (0.78 + rand() * 0.4);
    const tip = at.add(axis.scale(radius)).add(new V(0, pine ? -0.65 : 1.34 + rand() * 0.66, 0));
    {
      const bend = V.Lerp(at, tip, 0.54).add(new V(0, -0.26, 0));
      sh.limb(at, bend, r * 0.45, 0.07, bark, 5);
      sh.limb(bend, tip, 0.073, 0.012, bark, 4);
    }
    const tint = pine
      ? [0x365637, 0x214638, 0x486435]
      : willow
        ? [0x89a342, 0x598142, 0x9cad52]
        : birch
          ? [0x99ac31, 0x668737, 0xd2b649]
          : [0x517431, 0x749334, 0x94a53b];
    for (let k = 0; k < (cheap ? 3 : pine ? 4 : 7); k++) {
      const v = rand() * 6.28,
        w = (pine ? 1.03 : birch ? 1.07 : 1.58) * (0.75 + 0.56 * rand());
      const start = V.Lerp(at, tip, 0.39 + rand() * 0.54);
      const delta = new V(Math.cos(v) * w, (rand() - 0.5) * 0.68, Math.sin(v) * w);
      const up = willow
        ? new V(0.4, -2.9, 0.15)
        : pine
          ? axis.scale(1.43).add(new V(0.3, -1.32, 0.1))
          : new V(-Math.sin(v), 0.4 + rand() * 1.53, Math.cos(v)).scale(w);
      const end = start.add(up);
      sh.face(
        start.subtract(delta),
        start.add(delta),
        end.add(delta),
        end.subtract(delta),
        tint[Math.floor(rand() * 3)],
        pine ? 2 : 1,
        0.68 + 0.42 * t
      );
    }
  }
  return sh;
}
function prop(kind: string, far: boolean, cheap: boolean) {
  const sh = new Shape(),
    rand = random(kind.length * 81);
  if (kind === "rock" || kind === "gravel") {
    const scale = kind === "gravel" ? 0.14 : 1;
    const ring = Array.from({ length: 8 }, (_, j) =>
      new V(Math.cos(j * 0.785) * (0.75 + rand() * 0.37), rand() * 0.34, Math.sin(j * 0.785) * 0.81).scale(scale)
    );
    for (let i = 0; i < 8; i++) {
      const a = ring[i],
        b = ring[(i + 1) % 8],
        up = new V(0.18, 0.62, 0.12).scale(scale),
        bottom = new V(0, -0.62 * scale, 0);
      const c = a.scale(0.68).add(up),
        d = b.scale(0.68).add(up);
      sh.face(a.add(bottom), b.add(bottom), b, a, 0x877c62, kind === "rock" ? -1 : 0);
      sh.face(a, b, d, c, i % 3 ? 0xddd5c1 : 0xabb484, kind === "rock" ? -1 : 0);
      sh.face(c, d, up, up, i % 4 ? 0xeee4d1 : 0xbcbc82, kind === "rock" ? -1 : 0);
    }
  } else if (kind === "log") {
    for (let i = 0; i < 3; i++) {
      const x = i === 2 ? 0 : i * 0.27 - 0.14,
        y = i === 2 ? 0.32 : 0.095;
      sh.limb(new V(x, y, -0.82), new V(x, y, 0.94), 0.147, 0.124, 0x794228);
      for (const z of [-0.82, 0.94]) sh.limb(new V(x, y, z), new V(x, y, z + 0.004), 0.125, 0, 0xe3ac63);
    }
  } else if (kind === "cap") {
    for (let i = 0; i < 5; i++) {
      const x = rand() * 0.43,
        h = rand() * 0.16 + 0.08,
        z = rand() * 0.38;
      sh.limb(new V(x, 0, z), new V(x, h, z), 0.023, 0.018, 0xe9c496);
      sh.limb(new V(x, h, z), new V(x, h + 0.07, z), 0.103, 0.019, 0xd54e24, 8);
    }
  } else {
    const fern = kind === "fern",
      reed = kind === "reed",
      flower = kind === "flowers",
      gold = kind === "gold";
    const count = far ? 4 : fern ? 7 : flower ? 5 : cheap ? 8 : 12;
    for (let i = 0; i < count; i++) {
      const a = rand() * 6.28,
        x = (rand() - 0.5) * (fern ? 0.12 : 0.78),
        z = (rand() - 0.5) * (fern ? 0.12 : 0.78);
      const r = fern ? 0.17 : reed ? 0.022 : 0.008 + 0.017 * rand(),
        h = (0.65 + rand() * 0.65) * (reed ? 0.92 : flower ? 0.47 : fern ? 0.54 : gold ? 0.39 : 0.305);
      const dir = new V(Math.sin(a), 0, Math.cos(a)),
        side = new V(-dir.z, 0, dir.x).scale(r);
      const bottom = new V(x, -0.09, z),
        point = new V(x, h, z).add(dir.scale(fern ? 0.68 : 0.135)),
        mid = V.Lerp(bottom, point, 0.58).add(new V(0, 0.06, 0));
      const color = fern ? 0x579438 : reed ? 0x8a963a : gold ? 0xc3aa54 : rand() < 0.5 ? 0x91a531 : 0x729233;
      if (fern) {
        sh.face(bottom.subtract(side), bottom.add(side), point.add(side), point.subtract(side), color, 2);
        continue;
      }
      const n = new V(0.22, 1, 0.06),
        j = sh.p.length / 3;
      for (const p of [
        bottom.subtract(side),
        bottom.add(side),
        mid.add(side.scale(0.68)),
        mid.subtract(side.scale(0.68)),
        point,
      ])
        sh.vertex(p, n, color, 0.01, 0.99, p.y < 0 ? 0.44 : p.y < h ? 0.87 : 1.23);
      sh.idx.push(j, j + 1, j + 2, j, j + 2, j + 3, j + 3, j + 2, j + 4);
      if (flower) {
        const petal = i < 3 ? 0xffeabe : i < 5 ? 0xb586f5 : 0xffaf15;
        for (let k = 0; k < 5; k++) {
          const l = new V(Math.sin(k * 1.257) * 0.059, 0.025, Math.cos(k * 1.257) * 0.059),
            tip = point.add(l),
            s = new V(l.z, 0, -l.x).scale(0.56);
          sh.face(point, tip.add(s), tip.subtract(s), point, petal);
        }
      } else if (reed && i % 5 === 0) {
        sh.limb(bottom, point, 0.013, 0.012, 0x809035, 3);
        sh.limb(point, point.add(new V(0, 0.18, 0)), 0.027, 0.02, 0x7a4323, 5);
      }
    }
  }
  return sh;
}
export class Nursery {
  stone: Material;
  templates = new Map<string, Mesh>();
  constructor(
    private scene: Scene,
    private material: Material,
    private grass: Material
  ) {
    this.stone = surface(scene, "rock_face_03");
  }
  plant(tile: Tile, density: number, depleted: Record<string, number>, near: boolean, range: number) {
    const cheap = range <= 32;
    const groups = new Map<string, number[]>(),
      meshes: Mesh[] = [];
    const { i, j, step, count, positions } = tile;
    for (const p of tile.objects) {
      if (
        depleted[p.id] ||
        (!p.id && Math.abs(Math.sin(p.angle * 53)) > density) ||
        (step >= 4 && !canopy.includes(p.kind) && p.kind !== "rock")
      )
        continue;
      if (step >= 4 && cheap && (!canopy.includes(p.kind) || p.angle % 3 > 1.6)) continue;
      if (!near && !p.id && (range < 32 || step > 1 || p.angle % 4 > 1.05)) continue;
      if (!near && p.id && !solid(p)) continue;
      const key = p.kind;
      let data = groups.get(key);
      if (!data) {
        data = [];
        groups.set(key, data);
      }
      const x = (p.x - (i - 0.5) * tileSize) / step,
        z = (p.z - (j - 0.5) * tileSize) / step,
        a = Math.floor(z) * count + Math.floor(x);
      const h = (k: number) => positions[3 * k + 1];
      const y = triangle(h(a), h(a + 1), h(a + count), h(a + count + 1), x % 1, z % 1);
      const m = Matrix.Compose(
        new V(p.size, p.size, p.size),
        Quaternion.FromEulerAngles(0, p.angle, 0),
        new V(p.x, y, p.z)
      );
      data.push(...m.asArray());
    }
    for (const [kind, data] of groups) {
      const far = !near || step > 1,
        key = kind + far,
        isTree = canopy.includes(kind);
      let template = this.templates.get(key);
      if (!template) {
        template = (isTree ? tree(kind, far, cheap) : prop(kind, far, cheap)).mesh(key, this.scene);
        template.material =
          kind === "rock"
            ? this.stone
            : isTree || ["rock", "log", "gravel", "cap"].includes(kind)
              ? this.material
              : this.grass;
        template.setEnabled(false);
        this.templates.set(key, template);
      }
      const batch = template.clone(kind, null, true);
      // Thin instance matrices are geometry attributes. Each tile needs its own binding.
      batch.makeGeometryUnique();
      batch.setEnabled(true);
      batch.thinInstanceSetBuffer("matrix", new Float32Array(data), 16, true);
      batch.receiveShadows = !far;
      meshes.push(batch);
    }
    return meshes;
  }
}
export function solid(p: Placement) {
  return canopy.includes(p.kind) || p.kind === "rock" || p.kind === "log";
}
