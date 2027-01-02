import { type Scene, type ShadowGenerator, type Mesh } from "@babylonjs/core";
import { Shape, random } from "./geometry";
import { surface } from "./surfaces";
import { sites, type Region } from "../world/region";
export type Block = { x: number; z: number; w: number; d: number; base: number; top: number };
export function places(s: Scene, r: Region, shadow?: ShadowGenerator) {
  const plank = surface(s, "brown_planks_04"),
    stone = surface(s, "medieval_blocks_05");
  const blocks: Block[] = [],
    upgrades: Mesh[] = [];
  const oak = 0xf9c781,
    bark = 0x855536,
    slate = 0x485263,
    trim = 0xf7b765;
  const finish = (sh: Shape, name: string, rock = false, cast = true) => {
    const m = sh.mesh(name, s);
    m.material = rock ? stone : plank;
    m.freezeWorldMatrix();
    if (cast) shadow?.addShadowCaster(m, false);
    return m;
  };
  const wall = (sh: Shape, x: number, y: number, z: number, w: number, h: number, d: number, c: number) => {
    sh.box(x, y, z, w, h, d, c);
    blocks.push({ x, z, w: w / 2, d: d / 2, base: y - h / 2, top: y + h / 2 });
  };
  const home = new Shape(),
    foot = new Shape(),
    y = 1.38;
  foot.box(-7, y - 0.27, 10, 6.32, 0.62, 5.44, 0xc6ad88);
  home.box(-7, y + 0.082, 10, 6, 0.108, 5.25, oak);
  for (const sign of [-1, 1]) {
    const x = -7 + sign * 3;
    wall(home, x, y + 1.39, 10, 0.19, 2.82, 5.22, oak);
    wall(home, -7 + 2 * sign, y + 1.38, 7.4, 2, 2.74, 0.17, oak);
    home.beam([-7, y + 4.55, 10], [x + 0.56 * sign, y + 2.44, 10], 6.6, 0.21, slate);
    for (let j = 0; j < 8; j++) {
      const t = j / 8;
      home.box(-7 + sign * 3.56 * t, y + 4.65 - 2.11 * t, 10, 0.15, 0.13, 6.7, bark);
    }
    for (const z of [7.24, 12.73]) {
      home.box(x, y + 1.39, z, 0.29, 2.88, 0.31, bark);
      home.beam(
        [-7, y + 4.66, z === 7.24 ? 6.61 : 13.4],
        [x + 0.66 * sign, y + 2.45, z === 7.24 ? 6.61 : 13.4],
        0.24,
        0.24,
        trim
      );
      home.beam([x, y + 1.73, z], [x - sign * 0.94, y + 2.69, z], 0.17, 0.17, bark);
    }
    home.box(-7 + sign, y + 1.35, 7.23, 0.21, 2.72, 0.26, bark);
    home.box(-7 + 2 * sign, y + 1.43, 7.25, 0.94, 1.12, 0.13, bark);
    for (const a of [-1, 1])
      for (const b of [-1, 1])
        home.box(-7 + 2 * sign + a * 0.192, y + 1.43 + b * 0.221, 7.17, 0.325, 0.395, 0.05, 0xffb351);
    home.box(-7 + 2 * sign, y + 0.81, 7.13, 1.21, 0.11, 0.29, trim);
  }
  for (const z of [7.34, 12.62]) {
    home.box(-7, y + 2.69, z, 6.5, 0.23, 0.28, bark);
    for (let i = 0; i < 9; i++) home.box(-7, y + 2.82 + i * 0.19, z, 5.7 - i * 0.62, 0.2, 0.14, oak);
    home.box(-7, y + 3.58, z - 0.11, 0.19, 1.74, 0.19, bark);
  }
  wall(home, -7, y + 1.37, 12.6, 6, 2.78, 0.2, oak);
  wall(home, -7, y + 2.46, 7.4, 2, 0.42, 0.19, bark);
  blocks.push({ x: -7, z: 10, w: 3.2, d: 3, base: y + 2.76, top: y + 4.55 });
  home.box(-7, y + 0.02, 7, 2.3, 0.14, 0.68, bark);
  wall(home, -7, y + 0.97, 11.58, 2, 0.19, 0.92, trim);
  for (const x of [-7.78, -6.22]) for (const z of [11.26, 11.92]) home.box(x, y + 0.55, z, 0.15, 0.86, 0.15, bark);
  home.box(-7.5, y + 1.098, 11.55, 0.7, 0.072, 0.44, 0xffefba);
  home.box(-6.5, y + 1.14, 11.55, 0.24, 0.16, 0.21, slate);
  foot.box(-9, y + 2.61, 11.32, 0.72, 5.6, 0.8, 0xd4c196);
  foot.box(-9, y + 5.42, 11.32, 0.92, 0.18, 1, 0xab8769);
  finish(home, "Timber Lodge");
  finish(foot, "hearth", true);
  const lean = new Shape(),
    fence = new Shape();
  lean.box(-11.6, y + 2.38, 10, 3.6, 0.22, 5.88, slate);
  for (const z of [7.6, 12.4]) lean.box(-12.9, y + 1.16, z, 0.24, 2.34, 0.24, oak);
  for (let j = 0; j < 7; j++) fence.box(-10.24 + j, y - 0.02, 6.13, 1, 0.1, 1, 0xe7ceab);
  upgrades.push(finish(lean, "woodshed"), finish(fence, "paving", true));
  const bridge = new Shape();
  for (let n = -13; n <= 13; n++) {
    const z = 48 + n * 0.5;
    bridge.box(0, deck(z) - 0.09, z, 3.4, 0.18, 0.484, n % 2 ? trim : oak);
  }
  for (const x of [-1.48, 1.48]) {
    for (let j = -6; j <= 6; j += 2) {
      const z = 48 + j;
      bridge.box(x, deck(z) - 0.17, z, 0.19, 2.54, 0.19, bark);
      if (j < 6)
        for (const h of [0.5, 0.99])
          bridge.beam([x, deck(z) + h, z], [x, deck(z + 2) + h, z + 2], 0.127, 0.14, oak);
    }
    blocks.push({ x, z: 48, w: 0.09, d: 6, base: 0, top: 2.39 });
  }
  finish(bridge, "Alder Crossing");
  for (const site of sites.slice(2)) {
    const { x, z, kind, name } = site,
      y = r.ground(x, z),
      ruin = new Shape(),
      wood = new Shape(),
      tower = kind === "tower",
      rand = random(x + 700);
    const h = tower ? 15 : 4;
    for (let n = 0; n < 12; n++) {
      const a = (n * Math.PI) / 6;
      const v = tower ? h + (n % 2 ? 1 : 0) : 1 + rand() * h;
      if (!tower && n % 3 === 0) continue;
      const px = x + Math.cos(a) * 3,
        pz = z + Math.sin(a) * 3;
      wall(ruin, px, y + v / 2 - 3, pz, 1.72, v + 6, 1.72, 0xccbfa6);
    }
    if (tower) {
      for (let i = 0; i < 3; i++) ruin.box(x, y + 5 + i * 4, z, 7.95, 0.38, 7.95, 0x887d74);
      for (const a of [-1, 1])
        for (const b of [-1, 1]) wood.box(x + 2 * a, y + 16, z + 2 * b, 0.38, 5, 0.38, bark);
      for (const a of [-1, 1]) wood.beam([x, y + 21, z], [x + 4 * a, y + 17.6, z], 8, 0.42, 0x424958);
      wood.box(x, y + 21, z, 0.23, 9, 0.23, bark);
      wood.box(x + 1.47, y + 24.3, z, 3, 1.37, 0.09, 0xe03817);
      finish(wood, name + " spire", false, false);
    } else ruin.box(x, y + 3, z + 3, 6, 0.88, 1.7, 0xb5aa8b);
    finish(ruin, name, true, false);
  }
  return { blocks, level: (n: number) => upgrades.forEach((m, i) => m.setEnabled(n > i + 1)) };
}
export function deck(z: number) {
  return 1.49 - 0.012 * (z - 48) ** 2;
}
