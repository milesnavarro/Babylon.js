import { Mesh, Vector3 as V, VertexData, type Scene } from "@babylonjs/core";
export type Point = [number, number, number];
export function random(seed: number) {
  return () => ((seed = (Math.imul(seed, 1664525) + 1013904223) | 0) >>> 0) / 4294967296;
}
export class Shape {
  p: number[] = [];
  n: number[] = [];
  c: number[] = [];
  uv: number[] = [];
  idx: number[] = [];
  vertex(v: V, n: V, tint: number, u = 0.01, w = 0.99, light = 1) {
    this.p.push(v.x, v.y, v.z);
    this.n.push(n.x, n.y, n.z);
    this.c.push(
      ((tint >> 16) / 255) * light,
      (((tint >> 8) & 255) / 255) * light,
      ((tint & 255) / 255) * light,
      1
    );
    this.uv.push(u, w);
  }
  face(a: V, b: V, c: V, d: V, tint: number, tex = 0, light = 1) {
    const start = this.p.length / 3;
    const n = V.Cross(c.subtract(a), b.subtract(a)).normalize();
    const len = tex < 0 ? V.Distance(a, b) * 0.66 : 0,
      h = tex < 0 ? V.Distance(a, d) * 0.66 : 0;
    const x = tex > 0 ? (tex - 1) * 0.5 + 0.002 : tex < 0 ? 0 : 0.01,
      y = tex === 0 ? 0.99 : 0.01;
    const x2 = tex > 0 ? x + 0.496 : x + len,
      y2 = tex > 0 ? 0.99 : y + h;
    if (tex > 0) n.set(n.x * 0.26, 0.88, n.z * 0.26).normalize();
    this.vertex(a, n, tint, x, y, light);
    this.vertex(b, n, tint, x2, y, light);
    this.vertex(c, n, tint, x2, y2, light);
    this.vertex(d, n, tint, x, y2, light);
    this.idx.push(start, start + 1, start + 2, start, start + 2, start + 3);
  }
  beam(from: Point, to: Point, w: number, h: number, tint: number, tex = -1) {
    const a = new V(...from),
      b = new V(...to),
      axis = b.subtract(a).normalize();
    const side = V.Cross(axis, Math.abs(axis.y) > 0.99 ? V.Right() : V.Up()).normalize(),
      up = V.Cross(axis, side);
    const ring = (v: V) =>
      [0, 1, 2, 3].map((i) =>
        v.add(side.scale(i === 0 || i === 3 ? -w / 2 : w / 2)).add(up.scale(i < 2 ? -h / 2 : h / 2))
      );
    const l = ring(a),
      r = ring(b);
    for (let i = 0; i < 4; i++) {
      const j = (i + 1) % 4;
      this.face(l[i], r[i], r[j], l[j], tint, tex);
    }
    this.face(l[0], l[1], l[2], l[3], tint, tex);
    this.face(r[3], r[2], r[1], r[0], tint, tex);
  }
  box(x: number, y: number, z: number, w: number, h: number, d: number, tint: number, tex = -1) {
    this.beam([x - w / 2, y, z], [x + w / 2, y, z], d, h, tint, tex);
  }
  limb(a: V, b: V, r: number, end: number, tint: number, count = 6) {
    const dir = b.subtract(a).normalize(),
      side = V.Cross(dir, Math.abs(dir.y) > 0.93 ? V.Right() : V.Up()).normalize(),
      up = V.Cross(side, dir);
    const p = (i: number) =>
      side.scale(Math.cos((i * Math.PI * 2) / count)).add(up.scale(Math.sin((i * Math.PI * 2) / count)));
    for (let j = 0; j < count; j++) {
      const l = p(j),
        u = p(j + 1);
      this.face(
        a.add(l.scale(r)),
        a.add(u.scale(r)),
        b.add(u.scale(end)),
        b.add(l.scale(end)),
        tint,
        0,
        0.79 + 0.21 * Math.sin(j * 31)
      );
    }
  }
  mesh(name: string, scene: Scene) {
    const m = new Mesh(name, scene),
      v = new VertexData();
    v.positions = this.p;
    v.normals = this.n;
    v.indices = this.idx;
    v.colors = this.c;
    v.uvs = this.uv;
    v.applyToMesh(m);
    m.isPickable = false;
    m.receiveShadows = true;
    return m;
  }
}
