import { Region, type Config } from "./region.ts";
import { buildTile } from "./tile.ts";
let r: Region;
self.onmessage = ({ data }: { data: { cfg?: Config; i: number; j: number; step: number; span?: number } }) => {
  if (data.cfg) {
    r = new Region(data.cfg);
    return;
  }
  const tile = buildTile(r, data.i, data.j, data.step, data.span);
  const transfer = Object.values(tile)
    .filter((v) => ArrayBuffer.isView(v))
    .map((v) => (v as Float32Array).buffer);
  self.postMessage(tile, { transfer });
};
