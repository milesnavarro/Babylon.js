import {
  Scene,
  MeshBuilder,
  DirectionalLight,
  HemisphericLight,
  ShadowGenerator,
  Vector3 as V,
  Color3,
  Vector4,
  StandardMaterial,
  Matrix,
  Mesh,
  type ShaderMaterial,
  type PBRMaterial,
} from "@babylonjs/core";
import { distanceMaterial } from "./distance";
import { skyMaterial, type Wind } from "./surfaces";
import { random } from "./geometry";
import { smooth, clamp, type Region } from "../world/region";
import type { Settings } from "../ui/settings";
export const weather = ["Fair", "Clouds", "Overcast", "Rain", "Storm", "Mist", "Snow"];
export class Atmosphere {
  hours = 9.1;
  clock = 0;
  condition = 0;
  cloud = 0;
  rain = 0;
  mist = 0;
  auto = true;
  sun: DirectionalLight;
  hemi: HemisphericLight;
  sky: ShaderMaterial;
  distance: ShaderMaterial;
  shadows?: ShadowGenerator;
  drops: Mesh;
  constructor(
    private s: Scene,
    private q: Settings,
    private r: Region
  ) {
    const dome = MeshBuilder.CreateSphere("sky", { diameter: 3800, segments: 24 }, s);
    this.distance = distanceMaterial(s);
    this.sky = skyMaterial(s);
    dome.material = this.sky;
    dome.infiniteDistance = true;
    dome.isPickable = false;
    this.sun = new DirectionalLight("sun", new V(-0.7, -0.8, 0.3), s);
    this.hemi = new HemisphericLight("sky light", new V(0.12, 1, 0.22), s);
    this.hemi.groundColor.set(0.41, 0.375, 0.345);
    if (q.shadow) {
      this.sun.shadowFrustumSize = q.distance * 2;
      this.sun.shadowMinZ = 1;
      this.sun.shadowMaxZ = 240;
      this.shadows = new ShadowGenerator(q.shadow, this.sun);
      this.shadows.usePercentageCloserFiltering = true;
      this.shadows.filteringQuality = ShadowGenerator.QUALITY_LOW;
      this.shadows.bias = 0.00045;
      this.shadows.normalBias = 0.047;
      this.shadows.darkness = 0.18;
    }
    s.fogMode = Scene.FOGMODE_EXP;
    const rain = (this.drops = MeshBuilder.CreateBox("rain", { width: 0.018, height: 0.32, depth: 0.018 }, s));
    const m = new StandardMaterial("rain", s);
    m.disableLighting = true;
    m.emissiveColor.set(0.68, 0.78, 0.87);
    m.alpha = 0.46;
    rain.material = m;
    rain.setEnabled(false);
    rain.isPickable = false;
    const rand = random(1701),
      buf = new Float32Array(840 * 16);
    for (let i = 0; i < 840; i++)
      Matrix.Translation(rand() * 26 - 13, rand() * 26 - 13, rand() * 26 - 13).copyToArray(buf, i * 16);
    rain.thinInstanceSetBuffer("matrix", buf);
    rain.alwaysSelectAsActiveMesh = true;
  }
  tick(dt: number, eye: V, water: ShaderMaterial, soil: PBRMaterial, winds: Wind[]) {
    const { s, q, sun, hemi } = this;
    this.clock += dt;
    this.hours = (this.hours + dt / 116) % 24;
    if (this.auto)
      this.condition = this.clock < 150 ? 0 : Math.floor(this.r.rand(Math.floor(this.clock / 150), 17) * 6);
    const k = clamp(dt * 0.37),
      c = this.condition;
    this.cloud += ([0, 0.36, 0.72, 0.78, 1, 0.3, 0.72][c] - this.cloud) * k;
    this.rain += ((c === 3 ? 0.45 : c === 4 || c === 6 ? 1 : 0) - this.rain) * k;
    this.mist += ((c === 5 ? 1 : 0) - this.mist) * k;
    const a = ((this.hours - 6) * Math.PI) / 12,
      dir = new V(Math.cos(a), Math.sin(a) * 0.88, -0.42).normalize();
    const day = smooth(-0.22, 0.23, dir.y),
      gold = smooth(0.54, 0.025, Math.abs(dir.y)) * day;
    const bright = (0.28 + 0.72 * day) * (1 - this.cloud * 0.37);
    const sky = Color3.Lerp(new Color3(0.024, 0.053, 0.125), new Color3(0.215, 0.53, 0.85), day);
    const haze = Color3.Lerp(new Color3(0.103, 0.147, 0.254), new Color3(0.699, 0.799, 0.885), day);
    haze.g -= gold * 0.19;
    haze.b -= gold * 0.33;
    sky.scaleInPlace(1 - this.cloud * 0.32);
    haze.scaleInPlace(1 - this.cloud * 0.29);
    s.fogColor = haze;
    s.fogDensity = q.fog
      ? 0.00116 + this.mist * 0.014 + 0.006 * this.rain + 0.002 * gold * smooth(60, 5, eye.y)
      : 0.0001;
    s.clearColor.set(haze.r, haze.g, haze.b, 1);
    sun.direction = dir.scale(dir.y > 0 ? -1 : 1);
    sun.position.copyFrom(eye).addInPlace(sun.direction.scale(-116));
    sun.diffuse.set(1, 0.904 - 0.34 * gold, 0.724 - 0.49 * gold);
    sun.intensity = (0.16 + 3.16 * day) * (1 - this.cloud * 0.86) * smooth(0, 0.22, Math.abs(dir.y));
    hemi.diffuse.set(0.72, 0.825, 1);
    hemi.intensity = 0.32 + day * (0.54 + 0.34 * this.cloud);
    const params = new Vector4(s.fogDensity, bright, 0, 0);
    for (const m of [water, this.sky, this.distance])
      m.setVector3("eye", eye)
        .setVector3("sun", dir)
        .setColor3("sky", sky)
        .setColor3("haze", haze)
        .setFloat("clock", this.clock)
        .setFloat("storm", this.cloud)
        .setVector4("params", params);
    soil.roughness = 0.96 - this.rain * 0.52;
    soil.albedoColor.setAll(1 - this.rain * 0.32);
    for (const w of winds) {
      w.time = this.clock;
      w.speed = 0.74 + this.cloud + smooth(60, 192, eye.y);
    }
    this.drops.setEnabled(q.weather && this.rain > 0.05);
    if (this.drops.isEnabled()) {
      const snow = eye.y > 167 || c === 6;
      this.drops.scaling.set(snow ? 1.5 : 1, snow ? 0.18 : 1, 1);
      this.drops.thinInstanceCount = Math.floor(this.rain * 840);
      this.drops.position.copyFrom(eye);
      this.drops.position.y += ((this.clock * (snow ? 1.3 : 16)) % 4) * -1 + 2;
    }
  }
}
