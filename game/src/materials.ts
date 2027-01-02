import {
  Color3,
  CubeTexture,
  PBRMaterial,
  Scene,
  Texture,
} from "@babylonjs/core";

export type SurfaceMaps = {
  diff: Texture;
  nor: Texture;
  rough: Texture;
  ao?: Texture;
};

function loadTexture(scene: Scene, path: string, gamma = true): Texture {
  const texture = new Texture(path, scene, false, false);
  texture.gammaSpace = gamma;
  texture.wrapU = Texture.WRAP_ADDRESSMODE;
  texture.wrapV = Texture.WRAP_ADDRESSMODE;
  return texture;
}

export function loadSurface(scene: Scene, folder: string, withAo = true): SurfaceMaps {
  const root = `/__cursor/assets/textures/${folder}`;
  return {
    diff: loadTexture(scene, `${root}/diff.jpg`, true),
    nor: loadTexture(scene, `${root}/nor_gl.jpg`, false),
    rough: loadTexture(scene, `${root}/rough.jpg`, false),
    ao: withAo ? loadTexture(scene, `${root}/ao.jpg`, false) : undefined,
  };
}

export function pbrFromMaps(
  scene: Scene,
  name: string,
  maps: SurfaceMaps,
  options?: { metallic?: number; scale?: number; tint?: Color3 },
): PBRMaterial {
  const material = new PBRMaterial(name, scene);
  const scale = options?.scale ?? 8;
  for (const texture of [maps.diff, maps.nor, maps.rough, maps.ao]) {
    if (!texture) {
      continue;
    }
    texture.uScale = scale;
    texture.vScale = scale;
  }
  material.albedoTexture = maps.diff;
  material.bumpTexture = maps.nor;
  material.metallicTexture = maps.rough;
  material.useRoughnessFromMetallicTextureAlpha = false;
  material.useRoughnessFromMetallicTextureGreen = true;
  material.useMetallnessFromMetallicTextureBlue = false;
  material.metallic = options?.metallic ?? 0.02;
  material.roughness = 1;
  if (maps.ao) {
    material.ambientTexture = maps.ao;
    material.ambientTextureStrength = 0.85;
  }
  if (options?.tint) {
    material.albedoColor = options.tint;
  }
  material.environmentIntensity = 0.85;
  return material;
}

export function loadSky(scene: Scene): CubeTexture {
  const hdr = new CubeTexture(
    "/__cursor/assets/hdri/sky_2k.hdr",
    scene,
    undefined,
    undefined,
    undefined,
    undefined,
    undefined,
    undefined,
    undefined,
    ".hdr",
  );
  scene.environmentTexture = hdr;
  scene.environmentIntensity = 0.72;
  return hdr;
}
