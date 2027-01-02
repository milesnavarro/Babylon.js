// Pure world data. X is east, Z is north. All distances are metres.
export const VERSION = 1;
export const defaults = { seed: "Eldermere", size: 2048, relief: 1, erosion: 1, water: 0, forest: 1 };
export type Config = typeof defaults;
export const clamp = (x: number, a = 0, b = 1) => Math.max(a, Math.min(b, x));
export const mix = (a: number, b: number, t: number) => a + (b - a) * t;
export function smooth(a: number, b: number, x: number) {
  const t = clamp((x - a) / (b - a));
  return t * t * (3 - 2 * t);
}
export const biomes = ["Sun meadows", "Oakwood", "Black pines", "Highlands", "Reed fen", "Alpine", "River vale"];
export const road = (z: number) =>
  z < 48 ? 1.7 * Math.sin(z * 0.16) * smooth(47, 25, z) : (z - 48) * 0.21 + 3 * Math.sin((z - 48) * 0.09);
export const sites = [
  { name: "Timber Lodge", x: -7, z: 10, kind: "home" },
  { name: "Alder Crossing", x: 0, z: 48, kind: "bridge" },
  { name: "Beacon Tor", x: 22, z: 152, kind: "tower" },
  { name: "The Western Choir", x: -225, z: 86, kind: "ruin" },
  { name: "Ashen Watch", x: -360, z: -248, kind: "tower" },
  { name: "Pilgrim’s Rest", x: 242, z: -145, kind: "ruin" },
  { name: "Greywall Signal", x: 412, z: 343, kind: "tower" },
];
export const tileSize = 64;
export const tileIndex = (x: number) => Math.floor(x / tileSize + 0.5);
export function triangle(a: number, b: number, c: number, d: number, u: number, v: number) {
  return u + v <= 1 ? a + (b - a) * u + (c - a) * v : d + (c - d) * (1 - u) + (b - d) * (1 - v);
}
export class Region {
  key = 2166136261;
  half: number;
  // Catchments sampled along the north-south watershed at 8 m intervals.
  channels: { center: number; width: number; west: number; tributary: number }[] = [];
  cfg: Config;
  constructor(cfg: Config) {
    this.cfg = cfg;
    this.half = cfg.size / 2;
    for (const c of cfg.seed + "@" + VERSION) this.key = Math.imul(this.key ^ c.charCodeAt(0), 16777619);
    let catchment = 0,
      western = 0;
    for (let z = this.half + 256; z >= -this.half - 256; z -= 8) {
      let center = 15 + 4 * Math.sin(z * 0.177) + this.noise(z / 55, 9) * 52 + this.noise(z / 173, 18) * 130;
      // Seek the lowest corridor within the valley, pinning the ford and the bridge.
      let low = Infinity,
        delta = 0;
      for (let i = -3; i <= 3; i++) {
        const h = this.uplift(center + i * 6, z) + i * i * 0.55;
        if (h < low) {
          low = h;
          delta = i * 6;
        }
      }
      center = mix(
        15 + 2 * Math.sin(z * 0.23) - 32 * smooth(24, 72, z),
        center + delta,
        smooth(60, 156, Math.abs(z))
      );
      center = mix(center, -16, smooth(5, 0, Math.abs(z - 72)));
      if (z === 48) center = 0;
      const west = center - (z + 112) * (0.56 + 0.12 * this.noise(z / 80, 54));
      // Accumulate runoff of cross sections above the outlets. The western
      // watershed feeds the main stem once at the confluence.
      for (let x = -this.half; x < this.half; x += 32) {
        const runoff = (1 + this.noise(x / 170, z / 170) * 0.42) * (1 + clamp(this.uplift(x, z) / 210));
        if (z > -112 && x < (west + center) / 2) western += runoff;
        else catchment += runoff;
      }
      if (z === -112) catchment += western;
      this.channels.push({
        center,
        west,
        width: 1.95 + Math.sqrt(catchment) * 0.024,
        tributary: 1.45 + Math.sqrt(western) * 0.017,
      });
    }
    // Smooth the course, preserving the authored crossing.
    for (let i = 2; i < this.channels.length - 2; i++) {
      const a = this.channels,
        z = this.half + 256 - i * 8;
      if (Math.abs(z) > 80 && Math.abs(z + 112) > 16) {
        const shift = (a[i - 1].center + a[i + 1].center - 2 * a[i].center) * 0.32;
        a[i].center += shift;
        a[i].west += shift;
      }
    }
  }
  rand(x: number, z: number, layer = 0) {
    let v = Math.imul(x, 1597334677) ^ Math.imul(z, 3812015801) ^ Math.imul(layer, 1103515245) ^ this.key;
    v = Math.imul(v ^ (v >>> 16), 0x7feb352d);
    v = Math.imul(v ^ (v >>> 15), 0x846ca68b);
    return ((v ^ (v >>> 16)) >>> 0) / 4294967296;
  }
  noise(x: number, z: number) {
    const i = Math.floor(x),
      j = Math.floor(z),
      u = smooth(0, 1, x - i),
      v = smooth(0, 1, z - j);
    return (
      mix(mix(this.rand(i, j), this.rand(i + 1, j), u), mix(this.rand(i, j + 1), this.rand(i + 1, j + 1), u), v) *
        2 -
      1
    );
  }
  uplift(x: number, z: number) {
    const warp = this.noise(x / 115, z / 123) * 70;
    const ridge = Math.abs(z - 635 - Math.sin(x * 0.012) * 82 - warp);
    const peak = 1 - Math.abs(this.noise(x / 128 + 5, z / 101) + 0.37 * this.noise(x / 46, z / 59));
    const range =
      smooth(350, 15, ridge) *
      (74 + peak * 92 + 46 * Math.sin(x * 0.033)) *
      (1 - 0.58 * smooth(145, 0, Math.abs(x + 225)));
    const sides =
      smooth(310, 840, Math.abs(x) + warp) * (93 + 100 * peak) + smooth(-540, -950, z + warp) * (120 + 85 * peak);
    return (
      (range + sides + smooth(54, 370, Math.hypot(x, z)) * (32 + 32 * this.noise(x / 182, z / 169))) *
      this.cfg.relief
    );
  }
  waterAt(x: number, z: number) {
    const p = clamp((this.half + 256 - z) / 8, 0, this.channels.length - 1.001),
      i = Math.floor(p),
      a = this.channels[i],
      b = this.channels[i + 1];
    const center = mix(a.center, b.center, p - i),
      west = mix(a.west, b.west, p - i);
    const lake = smooth(114, 24, Math.abs(z + 415));
    let radius = mix(a.width, b.width, p - i) + lake * 65;
    let dx = Math.abs(x - mix(center, 25, lake));
    const w = mix(a.tributary, b.tributary, p - i) + 18 * smooth(39, 10, Math.abs(z - 221));
    const branch = z > -112 && Math.abs(x - west) - w < dx - radius;
    if (branch) {
      radius = w;
      dx = Math.abs(x - west);
    }
    const level =
      this.cfg.water +
      Math.max(-3, Math.min(z, 0) * 0.009) +
      Math.max(z, 0) * 0.007 +
      9 * smooth(235, 445, z) +
      16 * smooth(385, 397, z) +
      48 * smooth(430, 705, z);
    return { bank: dx - radius, level, radius, branch, center: mix(center, 25, lake), west };
  }
  height(x: number, z: number) {
    const { bank, level, radius } = this.waterAt(x, z);
    const basin = smooth(24, 160, Math.hypot(x, z));
    const m = this.uplift(x, z);
    const h = this.noise(x / 69, z / 74) * 9 + this.noise(x / 30, z / 29) * 3 + this.noise(x / 14, z / 13) * 0.82;
    const micro = this.noise(x / 5, z / 5) * 0.22 + this.noise(x / 1.8, z / 2) * 0.065;
    const erode =
      Math.pow(1 - Math.abs(this.noise(x / 42, z / 45) + 0.23 * this.noise(x / 14, z / 15)), 6) * this.cfg.erosion;
    const fold =
      smooth(20, 170, m) * (this.noise(x / 24, z / 24) * 11 + this.noise(x / 10, z / 12) * 4 - erode * 12);
    const knoll = smooth(89, 9, Math.hypot(x - 22, z - 152)) * 19;
    let hill = 1.26 + basin * (h + 5) + m + fold + knoll + micro + 0.46 * this.noise(x / 14, z / 17);
    hill = Math.max(0.95 + micro + Math.abs(h) * 0.3, hill);
    const depth = mix(0.36, clamp(radius * 0.32, 0.52, 4), smooth(2, 14, Math.abs(z + 32)));
    const bed = depth * (smooth(-radius, 1, bank) - 1) + micro * 0.42;
    const shore = 0.05 + Math.min(1.2, bank * 0.24) + micro * 0.4;
    const transition = mix(7, 62, smooth(3, 70, hill));
    let y = level + mix(bank < 0 ? bed : shore, hill, smooth(1, transition, bank));
    // Keep approach and interior flush and leave a flat expansion meadow.
    y = mix(y, 1.38, smooth(17, 6, Math.hypot(x + 7, z - 10)));
    y = mix(y, 1.35, smooth(11, 4, Math.hypot(x, z)));
    y = mix(
      y,
      level + 0.33 + clamp(bank, -3, 5) * 0.122,
      smooth(5, 1.8, Math.abs(x)) * smooth(12, 7, Math.abs(z - 48)) * smooth(-1, 3, bank)
    );
    return Math.fround(y);
  }
  ground(x: number, z: number) {
    const i = Math.floor(x),
      j = Math.floor(z);
    return triangle(
      this.height(i, j),
      this.height(i + 1, j),
      this.height(i, j + 1),
      this.height(i + 1, j + 1),
      x - i,
      z - j
    );
  }
  sample(
    x: number,
    z: number,
    y = this.height(x, z),
    slope = Math.hypot(this.height(x + 1, z) - y, this.height(x, z + 1) - y)
  ) {
    const { bank, level } = this.waterAt(x, z);
    const temp = clamp(0.78 - y * 0.0028 - (0.1 * z) / 1000 + 0.12 * this.noise(x / 170, z / 170));
    const moisture = clamp(0.46 + 0.31 * this.noise(x / 149 + 9, z / 124) + 0.33 * smooth(55, 0, bank));
    const fertility = moisture * smooth(0.76, 0.08, slope) * smooth(0.14, 0.65, temp);
    const alpine = smooth(167, 211, y + 0.056 * z - 35);
    const high = smooth(61, 132, y);
    const valley = smooth(56, 6, bank) * (1 - high) * smooth(4, 16, Math.hypot(x, z));
    const wet = smooth(1.9, 0.32, y - level) * smooth(23, 2, bank) * smooth(0.54, 0.8, moisture);
    const patch = this.noise(x / 74, z / 66) + 0.38 * this.noise(x / 21, z / 27);
    const woodland = clamp((0.55 + 0.55 * patch + 0.42 * (moisture - 0.5)) * this.cfg.forest);
    const clearing = smooth(0, 13, Math.abs(x - 2) - 4) * smooth(142, 90, z) * smooth(20, 45, z);
    const forest =
      (1 - 0.85 * smooth(20, 43, z) * smooth(148, 88, z) * (1 - clearing)) *
      mix(0.05, woodland, smooth(29, 65, Math.hypot(x, z))) *
      (1 - alpine) *
      smooth(1.1, 0.38, slope);
    const pine = smooth(38, 123, y + (1 - temp) * 22);
    const biome =
      alpine > 0.45
        ? 5
        : wet > 0.29
          ? 4
          : forest > 0.5
            ? pine > 0.48
              ? 2
              : 1
            : high > 0.38
              ? 3
              : valley > 0.95
                ? 6
                : 0;
    const path = Math.min(
      Math.abs(x - road(z)) + Math.max(0, Math.abs(z - 47) - 105),
      Math.abs(z - 5) + Math.max(0, Math.abs(x + 3.5) - 3.5)
    );
    return {
      y,
      slope,
      temp,
      moisture,
      fertility,
      alpine,
      high,
      valley,
      wet,
      forest,
      pine,
      biome,
      path,
      bank,
      level,
    };
  }
}
export type Habitat = ReturnType<Region["sample"]>;
