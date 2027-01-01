import { Color3, Color4, StandardMaterial, Scene, type BaseTexture } from "@babylonjs/core";

export const Palette = {
  sky: new Color4(0.49, 0.74, 0.93, 1),
  grass: new Color3(0.38, 0.72, 0.28),
  grassDark: new Color3(0.28, 0.58, 0.22),
  path: new Color3(0.86, 0.72, 0.32),
  pathEdge: new Color3(0.72, 0.58, 0.24),
  wall: new Color3(0.62, 0.52, 0.78),
  wallDark: new Color3(0.46, 0.38, 0.62),
  stone: new Color3(0.72, 0.7, 0.66),
  stoneWarm: new Color3(0.78, 0.7, 0.58),
  roofBlue: new Color3(0.22, 0.42, 0.82),
  roofRed: new Color3(0.78, 0.28, 0.24),
  roofGold: new Color3(0.9, 0.7, 0.22),
  wood: new Color3(0.62, 0.4, 0.22),
  woodDark: new Color3(0.42, 0.26, 0.14),
  leaf: new Color3(0.28, 0.62, 0.24),
  leafLight: new Color3(0.42, 0.74, 0.3),
  water: new Color3(0.22, 0.52, 0.78),
  banner: new Color3(0.82, 0.22, 0.28),
  gold: new Color3(0.92, 0.74, 0.28),
  tunic: new Color3(0.2, 0.38, 0.78),
  cape: new Color3(0.78, 0.2, 0.24),
  skin: new Color3(0.93, 0.76, 0.58),
  boot: new Color3(0.28, 0.18, 0.12),
  crystal: new Color3(0.42, 0.78, 0.92),
} as const;

export function mat(
  scene: Scene,
  name: string,
  color: Color3,
  options?: { gloss?: number; emissive?: Color3; texture?: BaseTexture; tint?: Color3 },
): StandardMaterial {
  const material = new StandardMaterial(name, scene);
  material.diffuseColor = options?.texture ? (options.tint ?? Color3.White()) : color;
  if (options?.texture) {
    material.diffuseTexture = options.texture;
  }
  material.specularColor = new Color3(options?.gloss ?? 0.18, options?.gloss ?? 0.18, options?.gloss ?? 0.18);
  material.emissiveColor = options?.emissive ?? Color3.Black();
  material.ambientColor = color.scale(0.35);
  return material;
}
