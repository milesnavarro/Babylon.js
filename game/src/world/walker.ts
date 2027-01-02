import { Vector3 as V, type Scene, SceneLoader, type UniversalCamera } from "@babylonjs/core";
import "@babylonjs/loaders/glTF";
import { solid } from "../render/foliage";
import { deck, type Block } from "../render/places";
import { startPoint } from "./tile";
import { clamp } from "./region";
import type { Stream } from "./stream";

export async function forester(scene: Scene) {
  const model = await SceneLoader.ImportMeshAsync("", "/land/", "forester.glb", scene);
  const root = model.meshes[0];
  const pivots = model.transformNodes.filter((p) => /^(arm|leg)/.test(p.name));
  for (const p of pivots) p.rotationQuaternion = null;
  for (const m of model.meshes) m.receiveShadows = true;
  let phase = 0,
    facing = 0;
  return {
    root,
    pose(pos: V, heading: number, dt: number, speed: number, jump: boolean) {
      root.position.copyFrom(pos);
      facing += Math.atan2(Math.sin(heading - facing), Math.cos(heading - facing)) * Math.min(1, dt * 13);
      root.rotationQuaternion = null;
      root.rotation.y = facing;
      phase += dt * (speed > 5 ? 12 : 8);
      const swing = jump ? 0.44 : Math.sin(phase) * Math.min(speed * 0.121, 0.81);
      for (const p of pivots)
        p.rotation.x = swing * (p.name.includes("-") ? -1 : 1) * (p.name.startsWith("arm") ? -1 : 1);
      root.position.y += 0.086 * swing * swing;
    },
  };
}
export class Walker {
  pos = new V();
  vy = 0;
  grounded = true;
  wet = false;
  yaw = 0;
  pitch = -0.019;
  distance = 6.65;
  heading = 0;
  fly = false;
  solids: Block[] = [];
  last = new V(9999, 0, 0);
  eye = new V();
  goal = new V();
  constructor(
    public world: Stream,
    public walls: Block[]
  ) {
    const { x, y, z } = startPoint(world.region);
    this.pos.set(x, y, z);
  }
  floor(x: number, z: number) {
    let y = this.world.ground(x, z);
    if (Math.abs(x + 7) < 3 && Math.abs(z - 10) < 2.7) y = Math.max(y, 1.516);
    if (Math.abs(x) < 1.5 && Math.abs(z - 48) < 6.75) y = Math.max(y, deck(z));
    return y;
  }
  contacts(force = false) {
    const p = this.pos;
    if (!force && V.DistanceSquared(p, this.last) < 1.3) return;
    this.last.copyFrom(p);
    this.solids = this.walls.filter((o) => Math.abs(o.x - p.x) < 18 && Math.abs(o.z - p.z) < 18);
    for (const o of this.world.nearby(p.x, p.z, 17)) {
      if (!solid(o)) continue;
      const size = o.kind === "rock" ? 0.65 : o.kind === "log" ? 0.34 : 0.224;
      this.solids.push({
        x: o.x,
        z: o.z,
        w: size * o.size,
        d: size * o.size,
        base: o.y - 0.56,
        top: o.y + (o.kind === "rock" ? 0.77 : o.kind === "log" ? 0.41 : 5) * o.size,
      });
    }
  }
  step(dt: number, vx: number, vz: number, jump: boolean, vertical: number) {
    const p = this.pos;
    if (this.fly) {
      const bound = this.world.region.half - 2;
      p.x = clamp(p.x + vx * dt * 4, -bound, bound);
      p.z = clamp(p.z + vz * dt * 4, -bound, bound);
      p.y = clamp(p.y + vertical * dt * 23, this.world.ground(p.x, p.z) + 0.3, 890);
      return;
    }
    this.contacts();
    if (jump && this.grounded) {
      this.vy = 7.2;
      this.grounded = false;
    }
    const dist = (this.wet ? 0.58 : 1) * dt;
    const limit = this.world.region.half - 2;
    let x = clamp(p.x + dist * vx, -limit, limit),
      z = clamp(p.z + dist * vz, -limit, limit);
    if (this.world.at(x, z)?.tile.step !== 1) return;
    let top = -Infinity,
      ceiling = Infinity;
    for (const o of this.solids) {
      const dx = x - o.x,
        dz = z - o.z;
      const ax = o.w + 0.31 - Math.abs(dx),
        az = o.d + 0.31 - Math.abs(dz);
      if (ax <= 0 || az <= 0) continue;
      if (o.base >= p.y + 1.78) {
        ceiling = Math.min(ceiling, o.base - 1.78);
        continue;
      }
      if (o.top <= p.y + (this.grounded ? 0.28 : 0.03)) {
        top = Math.max(top, o.top);
        continue;
      }
      // Project the capsule footprint out of the closest wall or corner.
      const nx = dx - clamp(dx, -o.w, o.w),
        nz = dz - clamp(dz, -o.d, o.d);
      const length = Math.hypot(nx, nz);
      if (length > 0) {
        const correction = Math.max(0, 0.31 - length) / length;
        x += nx * correction;
        z += nz * correction;
      } else if (ax < az) x += Math.sign(dx || 1) * ax;
      else z += Math.sign(dz || 1) * az;
    }
    let y = Math.max(this.floor(x, z), top);
    const level = this.world.region.waterAt(x, z).level;
    const gradient = y - this.floor(p.x, p.z);
    const steep = top < y && gradient > 0.018 + Math.hypot(x - p.x, z - p.z) * 1.12 && p.y < y;
    const constructed =
      (Math.abs(x + 7) < 3.5 && Math.abs(z - 10) < 3.2) || (Math.abs(x) < 1.55 && Math.abs(z - 48) < 7);
    if ((steep && !constructed) || y - p.y > 0.29 || (level - y > 1.17 && y < this.floor(p.x, p.z))) {
      x = p.x;
      z = p.z;
      y = this.floor(x, z);
    }
    this.wet = level - y > 0.12;
    this.vy -= dt * 22;
    if (p.y + this.vy * dt > ceiling) this.vy = 0;
    p.set(x, p.y + this.vy * dt, z);
    if (p.y <= y + (this.grounded ? 0.14 : 0) && this.vy <= 0) {
      p.y = y;
      this.vy = 0;
      this.grounded = true;
    } else this.grounded = false;
  }
  camera(cam: UniversalCamera) {
    const p = this.pos,
      cos = Math.cos(this.pitch),
      sx = Math.sin(this.yaw),
      cz = Math.cos(this.yaw);
    this.eye.set(p.x, p.y + 1.15, p.z);
    const along = (t: number) =>
      this.goal.set(p.x - sx * cos * t, this.eye.y + Math.sin(this.pitch) * t, p.z - cz * cos * t);
    let d = this.distance;
    if (!this.fly)
      for (let t = 0.14; t <= d + 0.14; t += 0.14) {
        const q = along(t);
        if (
          q.y < this.floor(q.x, q.z) + 0.24 ||
          this.solids.some(
            (o) =>
              q.y > o.base - 0.15 &&
              q.y < o.top + 0.16 &&
              Math.abs(o.x - q.x) < o.w + 0.17 &&
              Math.abs(o.z - q.z) < o.d + 0.17
          )
        ) {
          d = Math.max(0.09, t - 0.21);
          break;
        }
      }
    cam.position.copyFrom(along(d));
    cam.setTarget(this.eye);
    return d > 0.84 && !this.fly;
  }
}
