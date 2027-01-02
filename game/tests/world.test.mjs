// Node 22.18+ (native TypeScript stripping).
import { test } from "node:test";
import assert from "node:assert/strict";
import { Region, triangle, defaults, road, sites } from "../src/world/region.ts";
import { buildTile, startPoint } from "../src/world/tile.ts";
import { continents, season } from "../src/world/season.ts";
for (const count of [4, 5, 6])
  test("monthly world " + count, () => {
    const { lands, seats, edges, eligible, ended, rivals } = season(count);
    assert.equal(new Set(seats).size, 3 * count);
    assert.equal(new Set(edges.map((e) => e[2])).size, 4);
    assert.equal(edges.length, { 4: 4, 5: 7, 6: 10 }[count]);
    assert.equal(new Set(edges.map(([a, b]) => [a, b].sort().join())).size, edges.length);
    assert.deepEqual(
      lands,
      count === 4 ? ["Hrimholt", "Eldermere", "Solvane", "Varkuun"] : Object.keys(continents).slice(0, count)
    );
    assert.ok(!eligible(16, "Eldermere", "Solvane", "Sunhold", rivals));
    const united = { ...rivals, Rivercrown: "Sunhold", Oakmere: "Sunhold" };
    assert.ok(!eligible(14, "Eldermere", "Solvane", "Sunhold", united));
    assert.ok(eligible(15, "Eldermere", "Solvane", "Sunhold", united));
    const all = Object.fromEntries(seats.map((seat) => [seat, "Sunhold"]));
    assert.ok(!eligible(16, "Hrimholt", "Solvane", "Sunhold", all));
    assert.ok(!eligible(16, "Kaelthorn", "Varkuun", "Sunhold", all));
    assert.ok(ended(false, all) && ended(true, rivals) && !ended(false, united));
  });
for (const seed of ["Eldermere", "Alder", "Rainfall", "572"])
  test("watershed, climate, start, seams and ground " + seed, () => {
    const r = new Region({ ...defaults, seed }),
      other = new Region({ ...defaults, seed });
    assert.deepEqual(startPoint(r), { x: 0, y: r.ground(0, 0), z: 0 });
    const a = buildTile(r, 0, 0, 1),
      b = buildTile(r, 1, 0, 1);
    buildTile(other, -5, 3, 2);
    assert.deepEqual(buildTile(other, 0, 0, 1), a);
    for (let j = 0; j < 65; j++)
      for (const [name, n] of [
        ["positions", 3],
        ["colors", 4],
        ["normals", 3],
        ["uv", 2],
        ["water", 3],
      ]) {
        const offset = (j * 65 + 64) * n;
        assert.deepEqual(a[name].slice(offset, offset + n), b[name].slice(j * 65 * n, j * 65 * n + n));
      }
    for (const p of a.objects.filter((p) => p.id)) {
      const i = Math.floor(p.x),
        j = Math.floor(p.z),
        k = (j + 32) * 65 + i + 32;
      const h = (d) => a.positions[3 * (k + d) + 1];
      assert.equal(p.y, triangle(h(0), h(1), h(65), h(66), p.x - i, p.z - j));
    }
    for (const resource of ["wood", "stone"])
      assert.ok(a.objects.some((o) => o.resource === resource && Math.hypot(o.x, o.z) < 7));
    assert.ok(r.sample(0, 0).slope < 0.08 && r.waterAt(0, 0).bank > 5);
    assert.ok(r.waterAt(15, 0).bank < 0);
    for (let z = 0; z < 40; z += 0.5)
      assert.ok(Math.abs(r.ground(road(z), z) - r.ground(road(z + 0.5), z + 0.5)) < 0.45);
    assert.equal(sites[1].x, r.waterAt(0, 48).center);
    const habitats = new Set();
    for (let x = -992; x <= 992; x += 32) for (let z = -992; z <= 992; z += 32) habitats.add(r.sample(x, z).biome);
    assert.equal(habitats.size, 7);
    let last = Infinity;
    for (let z = r.half; z >= -r.half; z--) {
      const w = r.waterAt(0, z);
      assert.ok(w.level <= last);
      last = w.level;
      assert.ok(r.ground(w.center, z) < w.level, "dry channel at " + z);
    }
  });
