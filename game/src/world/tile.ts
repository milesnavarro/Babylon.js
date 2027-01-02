import { Region, smooth, clamp, road, sites, tileSize, type Habitat } from "./region.ts";

export type Placement = {
  x: number;
  y: number;
  z: number;
  size: number;
  angle: number;
  kind: string;
  id: string;
  resource?: string;
};
export const starter: Placement[] = [
  { kind: "log", x: -3, z: 3, size: 1, resource: "wood" },
  { kind: "rock", x: 3.5, z: 5, size: 1, resource: "stone" },
  { kind: "oak", x: -12, z: 1, size: 1.2 },
  { kind: "oak", x: 11, z: 10, size: 1.12 },
  { kind: "birch", x: -4, z: 18, size: 1 },
  { kind: "birch", x: 10, z: 18, size: 1.1 },
  { kind: "oak", x: -16, z: 16, size: 1.4 },
  { kind: "rock", x: 5, z: 6, size: 0.73 },
  { kind: "rock", x: 4.5, z: 7, size: 0.56 },
  { kind: "log", x: -14, z: 6, size: 1, resource: "wood" },
].map((v, i) => ({ ...v, angle: i * 1.76, id: "start/" + i, y: 0 }));
// The lodge occupies a reserved meadow. Choose the first safe camera line in
// that clearing only after checking the ground, river, supplies and route.
export function startPoint(r: Region) {
  for (const [x, z] of [
    [0, 0],
    [0, -2],
    [1, -1],
    [-1, -1],
    [0, -4],
  ]) {
    const s = r.sample(x, z);
    if (s.slope > 0.11 || s.bank < 5 || s.bank > 24 || s.y < s.level + 0.4) continue;
    const d = (v: Placement) => Math.hypot(v.x - x, v.z - z);
    if (
      starter.some((v) => d(v) < 1.8) ||
      !["wood", "stone"].every((k) => starter.some((v) => v.resource === k && d(v) < 11))
    )
      continue;
    if (![-1, 0, 1].every((a) => Math.abs(r.ground(x + 2 * a, z - 3) - s.y) < 0.29)) continue;
    let accessible = true;
    for (let i = 1; i < 8; i++)
      if (Math.abs(r.ground(x, z + i) - r.ground(x, z + i - 1)) > 0.32) accessible = false;
    if (accessible) return { x, z, y: r.ground(x, z) };
  }
  throw Error("No safe starting point in this meadow");
}
function open(x: number, z: number, s: Habitat) {
  return (
    s.path > 2.2 &&
    Math.abs(x - road(z)) + Math.max(0, Math.abs(z - 44) - 111) > 3 &&
    sites.every((p) => Math.hypot(p.x - x, p.z - z) > 7) &&
    Math.hypot(x, z) > 17 &&
    !(z > 20 && z < 100 && Math.abs(x - 3) < 8)
  );
}
function deposit(s: Habitat, n: number) {
  if (s.bank < 2) return "clay";
  if (s.high > 0.4) return n < 0.05 ? "rare minerals" : n < 0.4 ? "iron" : n < 0.75 ? "copper" : "coal";
  return "stone";
}
export function scatter(r: Region, i: number, j: number, step: number) {
  const objects: Placement[] = [],
    x0 = (i - 0.5) * tileSize,
    z0 = (j - 0.5) * tileSize;
  if (!i && !j) for (const v of starter) objects.push({ ...v, y: r.ground(v.x, v.z) });
  // A fixed cell margin keeps trunks and outcrops separated across tile borders.
  for (let a = x0; a < x0 + tileSize; a += 4)
    for (let b = z0; b < z0 + tileSize; b += 4) {
      const roll = (k: number) => r.rand(a, b, k);
      const x = a + 1.04 + roll(1) * 1.92,
        z = b + 1.04 + roll(2) * 1.92;
      const s = r.sample(x, z);
      if (!open(x, z, s) || s.bank < -0.25 || s.alpine > 0.86) continue;
      const tree =
        roll(3) < (0.018 + 0.63 * s.forest ** 2 + 0.14 * s.wet) * (0.8 + s.fertility) &&
        s.slope < 0.68 &&
        s.bank > 1;
      const stone = !tree && roll(4) < 0.025 + s.slope * 0.23 + s.high * 0.08 + 0.12 * s.wet;
      const log = !tree && !stone && roll(6) < 0.026 + s.forest * 0.038;
      const n = roll(7);
      const kind = tree
        ? s.pine > roll(5)
          ? "pine"
          : s.wet > 0.35
            ? "willow"
            : n < 0.42
              ? "birch"
              : "oak"
        : stone
          ? "rock"
          : log
            ? "log"
            : n < 0.32
              ? "fern"
              : n < 0.65
                ? "flowers"
                : "cap";
      if (!tree && !stone && !log && (step > 1 || roll(8) > 0.07 + s.forest * 0.24)) continue;
      const size = tree
        ? 0.6 + roll(9) * 0.72
        : stone
          ? 0.47 + roll(9) * (0.75 + s.high * 1.34)
          : 0.75 + roll(9) * 0.65;
      const resource =
        tree || log
          ? "wood"
          : stone
            ? deposit(s, roll(10))
            : kind === "cap"
              ? "mushrooms"
              : kind === "fern"
                ? "medicinal plants"
                : s.forest > 0.32
                  ? "berries"
                  : "herbs";
      objects.push({ x, z, y: r.ground(x, z), angle: n * 29, size, kind, resource, id: a + "/" + b });
    }
  if (step === 1) {
    const count = 5400;
    for (let k = 0; k < count; k++) {
      const x = x0 + tileSize * r.rand(i, j, 11000 + k),
        z = z0 + tileSize * r.rand(i, j, 21000 + k);
      if ((Math.abs(x + 7) < 4 && Math.abs(z - 10) < 3.6) || (Math.abs(x) < 1.6 && Math.abs(z - 48) < 10))
        continue;
      const y = r.ground(x, z),
        s = r.sample(x, z, y);
      const n = r.rand(i, j, 31000 + k),
        clump = r.noise(x * 0.23, z * 0.23);
      if (
        s.path < 0.85 + n * 0.53 ||
        s.bank < -0.54 ||
        s.slope > 0.84 ||
        n > 0.85 + clump * 0.34 - 0.5 * s.forest - 0.68 * s.high
      )
        continue;
      const kind =
        s.bank < 1.7
          ? "reed"
          : n < 0.041
            ? "gravel"
            : n < 0.088 && s.forest > 0.35
              ? "fern"
              : n < 0.155 && clump > 0.18
                ? "flowers"
                : n > 0.48
                  ? "gold"
                  : "grass";
      objects.push({
        x,
        y,
        z,
        angle: k * 2.4,
        kind,
        size: (0.64 + clump * 0.4 + r.rand(i, j, 41000 + k) * 0.68) * (1 - s.high * 0.45),
        id: "",
      });
    }
  }
  return objects;
}
export function buildTile(r: Region, i: number, j: number, step: number, span = tileSize) {
  const count = span / step + 1,
    n = count * count,
    positions = new Float32Array(n * 3),
    normals = new Float32Array(n * 3),
    colors = new Float32Array(n * 4),
    uv = new Float32Array(n * 2),
    water = new Float32Array(n * 3),
    depth = new Float32Array(n * 2);
  const wet: number[] = [];
  for (let a = 0; a < n; a++) {
    const x = (i - 0.5) * span + (a % count) * step,
      z = (j - 0.5) * span + Math.floor(a / count) * step;
    const y = r.height(x, z),
      dx = (r.height(x + 1, z) - r.height(x - 1, z)) * 0.5,
      dz = (r.height(x, z + 1) - r.height(x, z - 1)) * 0.5;
    const s = r.sample(x, z, y, Math.hypot(dx, dz)),
      len = Math.hypot(dx, 1, dz);
    positions.set([x, y, z], 3 * a);
    normals.set([-dx / len, 1 / len, -dz / len], a * 3);
    const moss = s.forest * (0.8 + s.moisture * 0.2),
      dry = clamp(0.62 - s.moisture + 0.37 * r.noise(x * 0.13, z * 0.13) + 0.27 * s.high);
    const rock = smooth(0.41, 0.98, s.slope + 0.26 * s.high);
    const path = smooth(1.86, 0.56, s.path + r.noise(x * 0.6, z * 0.6) * 0.36),
      bank = smooth(2.6, 0.1, s.bank);
    const snow = s.alpine * smooth(1.62, 0.49, s.slope);
    let red = 0.35 + dry * 0.34,
      green = 0.49 + dry * 0.06,
      blue = 0.094 + dry * 0.092;
    function blend(t: number, a: number, b: number, c: number) {
      red += (a - red) * t;
      green += (b - green) * t;
      blue += (c - blue) * t;
    }
    blend(moss, 0.18, 0.166, 0.057);
    blend(s.wet, 0.19, 0.25, 0.088);
    blend(bank, 0.37, 0.285, 0.18);
    blend(rock, 0.32, 0.31, 0.29);
    blend(path, 0.58, 0.366, 0.185);
    blend(snow, 0.88, 0.96, 1.07);
    const variation = 1 + 0.23 * r.noise(x / 8, z / 9) + 0.073 * r.noise(x * 0.87, z * 0.87);
    colors.set([red * variation, green * variation, blue * variation, 1], 4 * a);
    uv.set([Math.max(path, bank, moss * 0.67), rock], a * 2);
    water.set([x, s.level, z], 3 * a);
    depth.set([s.level - y, s.bank], 2 * a);
    if (
      a >= count &&
      a % count &&
      Math.min(s.bank, depth[(a - 1) * 2 + 1], depth[(a - count) * 2 + 1], depth[(a - count - 1) * 2 + 1]) <
        step * 1.45
    )
      wet.push(a - count - 1, a - count, a - 1, a - 1, a - count, a);
  }
  const objects = span === tileSize ? scatter(r, i, j, step) : [];
  // Bake soft occlusion near trunks, foundations and stones. Fade to zero at
  // boundaries so independent neighbours retain exactly the same edge colour.
  if (step <= 2) {
    for (const p of objects) {
      if (!p.id) continue;
      const tree = p.kind === "birch" || p.kind === "oak" || p.kind === "pine" || p.kind === "willow";
      const radius = (tree ? 4.3 : p.kind === "rock" ? 1.64 : 1.09) * p.size;
      const u = (p.x - (i - 0.5) * span) / step,
        v = (p.z - (j - 0.5) * span) / step;
      for (let x = Math.max(1, Math.floor(u - radius / step)); x < Math.min(count - 1, u + radius / step); x++)
        for (let z = Math.max(1, Math.floor(v - radius / step)); z < Math.min(count - 1, v + radius / step); z++) {
          const light = 1 - (tree ? 0.56 : 0.68) * smooth(radius, 0, Math.hypot(x - u, z - v) * step);
          for (let k = 0; k < 3; k++) colors[4 * (z * count + x) + k] *= light;
        }
    }
    if (!i && !j)
      for (let a = 0; a < n; a++) {
        const dist = Math.max(Math.abs(positions[3 * a] + 7) - 3.2, Math.abs(positions[3 * a + 2] - 10) - 3);
        for (let k = 0; k < 3; k++) colors[4 * a + k] *= 1 - 0.75 * smooth(1.24, -0.18, dist);
      }
  }
  return { i, j, step, count, positions, normals, colors, uv, water, depth, wet: new Uint32Array(wet), objects };
}
export type Tile = ReturnType<typeof buildTile>;
export function indices(count: number) {
  const out = new Uint32Array((count - 1) ** 2 * 6);
  let at = 0;
  for (let a = 0; a < count * count; a++)
    if (a >= count && a % count) {
      out.set([a - count - 1, a - count, a - 1, a - 1, a - count, a], at);
      at += 6;
    }
  return out;
}
