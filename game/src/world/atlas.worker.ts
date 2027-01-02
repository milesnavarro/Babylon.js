import { Region, clamp, biomes, type Config } from "./region.ts";
const colors = [
  [202, 183, 123],
  [98, 128, 78],
  [63, 99, 80],
  [165, 142, 106],
  [109, 148, 116],
  [230, 225, 204],
  [173, 177, 108],
];
self.onmessage = ({ data }: { data: { cfg: Config; layer: string } }) => {
  const r = new Region(data.cfg),
    n = 512,
    step = r.cfg.size / n,
    pixels = new Uint8ClampedArray(n * n * 4);
  const jumps = Array<[number, number] | undefined>(biomes.length);
  for (let j = 0; j < n; j++)
    for (let i = 0; i < n; i++) {
      const x = (i + 0.5) * step - r.half,
        z = r.half - (j + 0.5) * step;
      const h = r.height(x, z),
        dx = (r.height(x + 2, z) - h) * 0.5,
        dz = (r.height(x, z + 2) - h) * 0.5;
      const s = r.sample(x, z, h, Math.hypot(dx, dz));
      if (s.bank > 2 && s.slope < 0.38 && Math.abs(x) < r.half - 24 && Math.abs(z) < r.half - 24) {
        const last = jumps[s.biome];
        if (!last || Math.hypot(...last) > Math.hypot(x, z)) jumps[s.biome] = [x, z];
      }
      const l = data.layer;
      let color = colors[s.biome],
        light = clamp(1 + 0.37 * dx - 0.35 * dz, 0.58, 1.26) + (r.rand(i, j) - 0.5) * 0.088;
      if (h % 22 < 0.9 && h > 18) light *= 0.82;
      if (s.bank < 0.25) color = [58, 121, 135];
      if (l === "Biomes") light = 1;
      if (l === "Moisture") color = [196 - s.moisture * 165, 175, 85 + s.moisture * 147];
      if (l === "Elevation") color = [h * 0.65 + 42, h * 0.64 + 52, h * 0.69 + 56];
      if (l === "Temperature") color = [s.temp * 248, 135, 255 - s.temp * 244];
      if (l === "Drainage") color = s.bank > 1 ? [169, 144, 114] : [19, 137, 235];
      pixels.set([color[0] * light, color[1] * light, color[2] * light, 255], (j * n + i) * 4);
    }
  self.postMessage({ pixels, jumps, n }, { transfer: [pixels.buffer] });
};
