import {
  AbstractMesh,
  Color3,
  Matrix,
  Mesh,
  MeshBuilder,
  Quaternion,
  Scene,
  ShadowGenerator,
  TransformNode,
  Vector3,
  VertexBuffer,
} from "@babylonjs/core";
import { instantiateModel, modelBounds, snapToGround, type LoadedModel } from "./assets";
import { loadSurface, pbrFromMaps } from "./materials";

export type Interactable = {
  id: string;
  name: string;
  kind: "building" | "resource";
  position: Vector3;
  radius: number;
  resource?: "wood" | "stone";
  amount?: number;
  mesh?: Mesh;
};

export type World = {
  interactables: Interactable[];
  shadowCasters: AbstractMesh[];
  cameraBlockers: AbstractMesh[];
  ground: Mesh;
  millBlades: TransformNode | null;
  grass: Mesh | null;
  grassMatrices: Float32Array | null;
  grassCount: number;
  setLodgeLevel: (level: number) => void;
  lodgeCollider: Mesh;
  update: (time: number, cameraPosition: Vector3, grassEnabled: boolean) => void;
  heightAt: (x: number, z: number) => number;
};

const VILLAGE_SCALE = 3.05;
const PROP_SCALE = 4.4;
const TREE_SCALE = 4.2;
const BUSH_SCALE = 1.35;
const GRASS_SCALE = 0.72;

function fade(t: number): number {
  return t * t * (3 - 2 * t);
}

function hash(x: number, z: number): number {
  const n = Math.sin(x * 127.1 + z * 311.7) * 43758.5453;
  return n - Math.floor(n);
}

function valueNoise(x: number, z: number): number {
  const x0 = Math.floor(x);
  const z0 = Math.floor(z);
  const tx = fade(x - x0);
  const tz = fade(z - z0);
  const a = hash(x0, z0);
  const b = hash(x0 + 1, z0);
  const c = hash(x0, z0 + 1);
  const d = hash(x0 + 1, z0 + 1);
  return a + (b - a) * tx + (c - a) * tz + (a - b - c + d) * tx * tz;
}

export function terrainHeight(x: number, z: number): number {
  const rolling =
    valueNoise(x * 0.018, z * 0.018) * 3.4 +
    valueNoise(x * 0.045, z * 0.045) * 1.3 +
    valueNoise(x * 0.11, z * 0.11) * 0.35;
  const village = Math.hypot(x * 0.72, z + 2);
  const flatten = Math.min(1, Math.max(0, (village - 28) / 26));
  const ridge = Math.max(0, Math.hypot(x, z) - 86);
  const mountains = Math.min(16, ridge * ridge * 0.012);
  return rolling * (0.18 + flatten * 0.82) + mountains;
}

function colliderBox(
  scene: Scene,
  name: string,
  position: Vector3,
  size: Vector3,
  blockers: AbstractMesh[],
): Mesh {
  const box = MeshBuilder.CreateBox(name, { width: size.x, height: size.y, depth: size.z }, scene);
  box.position.copyFrom(position);
  box.isVisible = false;
  box.checkCollisions = true;
  box.isPickable = true;
  blockers.push(box);
  return box;
}

function place(
  model: LoadedModel,
  x: number,
  z: number,
  yaw: number,
  heightAt: (x: number, z: number) => number,
  yOffset = 0,
): void {
  model.root.position.set(x, heightAt(x, z) + yOffset, z);
  model.root.rotation.y = yaw;
  snapToGround(model.root, model.meshes, heightAt(x, z) + yOffset);
}

export async function buildWorld(scene: Scene, shadows: ShadowGenerator): Promise<World> {
  const grassMaps = loadSurface(scene, "leafy_grass");
  const dirtMaps = loadSurface(scene, "brown_mud");
  const forestMaps = loadSurface(scene, "forrest_ground_01");
  const cobbleMaps = loadSurface(scene, "cobblestone_floor_001", false);
  const stoneMaps = loadSurface(scene, "medieval_blocks_05");
  const plankMaps = loadSurface(scene, "brown_planks_04");
  const roofMaps = loadSurface(scene, "clay_roof_tiles");

  const grassMat = pbrFromMaps(scene, "terrainGrass", grassMaps, { scale: 28, tint: new Color3(0.78, 0.84, 0.7) });
  const dirtMat = pbrFromMaps(scene, "dirtRoad", dirtMaps, { scale: 6, tint: new Color3(0.86, 0.78, 0.66) });
  const cobbleMat = pbrFromMaps(scene, "cobbleRoad", cobbleMaps, { scale: 5 });
  const forestMat = pbrFromMaps(scene, "forestFloor", forestMaps, { scale: 18, tint: new Color3(0.7, 0.74, 0.62) });
  const stoneMat = pbrFromMaps(scene, "castleStone", stoneMaps, { scale: 2.4 });
  const plankMat = pbrFromMaps(scene, "castleWood", plankMaps, { scale: 2.2 });
  const roofMat = pbrFromMaps(scene, "castleRoof", roofMaps, { scale: 3.2, tint: new Color3(0.72, 0.78, 0.9) });

  const ground = MeshBuilder.CreateGround("terrain", { width: 240, height: 240, subdivisions: 96 }, scene);
  const positions = ground.getVerticesData(VertexBuffer.PositionKind);
  if (positions) {
    for (let i = 0; i < positions.length; i += 3) {
      positions[i + 1] = terrainHeight(positions[i], positions[i + 2]);
    }
    ground.updateVerticesData(VertexBuffer.PositionKind, positions, true);
    ground.createNormals(true);
    ground.refreshBoundingInfo();
  }
  ground.material = grassMat;
  ground.receiveShadows = true;
  ground.checkCollisions = true;

  const forestSkirt = MeshBuilder.CreateGround("forestSkirt", { width: 240, height: 240, subdivisions: 48 }, scene);
  const skirt = forestSkirt.getVerticesData(VertexBuffer.PositionKind);
  if (skirt) {
    for (let i = 0; i < skirt.length; i += 3) {
      const x = skirt[i];
      const z = skirt[i + 2];
      const edge = Math.max(0, Math.hypot(x, z) - 52);
      skirt[i + 1] = terrainHeight(x, z) + 0.03;
      if (edge < 8) {
        skirt[i + 1] -= 0.2;
      }
    }
    forestSkirt.updateVerticesData(VertexBuffer.PositionKind, skirt);
    forestSkirt.createNormals(true);
  }
  forestSkirt.material = forestMat;
  forestSkirt.visibility = 0.0;
  forestSkirt.isPickable = false;

  const shadowCasters: AbstractMesh[] = [];
  const cameraBlockers: AbstractMesh[] = [];
  const interactables: Interactable[] = [];
  const heightAt = terrainHeight;

  const addShadow = (meshes: AbstractMesh[]) => {
    for (const mesh of meshes) {
      shadows.addShadowCaster(mesh);
      shadowCasters.push(mesh);
    }
  };

  const road = MeshBuilder.CreateGround("cobbleRoad", { width: 6.4, height: 36, subdivisions: 16 }, scene);
  const roadPos = road.getVerticesData(VertexBuffer.PositionKind);
  if (roadPos) {
    for (let i = 0; i < roadPos.length; i += 3) {
      const x = roadPos[i] + Math.sin((roadPos[i + 2] + 26) * 0.15) * 0.28;
      const z = roadPos[i + 2] + 26;
      roadPos[i] = x;
      roadPos[i + 1] = heightAt(x, z) + 0.08;
      roadPos[i + 2] = z;
    }
    road.updateVerticesData(VertexBuffer.PositionKind, roadPos);
    road.createNormals(true);
    road.refreshBoundingInfo();
  }
  road.material = cobbleMat;
  road.receiveShadows = true;

  const dirt = MeshBuilder.CreateGround("dirtRoad", { width: 3.4, height: 28, subdivisions: 6 }, scene);
  dirt.rotation.y = 1.15;
  dirt.position.set(-10, 0, 8);
  const dirtPos = dirt.getVerticesData(VertexBuffer.PositionKind);
  if (dirtPos) {
    for (let i = 0; i < dirtPos.length; i += 3) {
      dirtPos[i + 1] = 0.04;
    }
    dirt.updateVerticesData(VertexBuffer.PositionKind, dirtPos);
  }
  dirt.material = dirtMat;
  dirt.receiveShadows = true;
  dirt.position.y = heightAt(-10, 8);

  const castle = await instantiateModel(scene, "SunholdCastle.glb", "sunholdCastle", { scale: 1 });
  castle.root.position.set(0, heightAt(0, 0) - 0.15, 0);
  snapToGround(castle.root, castle.meshes, heightAt(0, 0) - 0.05);
  for (const mesh of castle.meshes) {
    const name = `${mesh.material?.name ?? ""} ${mesh.name}`;
    if (name.includes("Roof") || name.includes("roof")) {
      mesh.material = roofMat;
    } else if (name.includes("Wood") || name.includes("Plaster") || name.includes("door") || name.includes("banner") || name.includes("hall") || name.includes("throne")) {
      mesh.material = plankMat;
    } else if (name.includes("Stone") || name.includes("keep") || name.includes("wall") || name.includes("tower") || name.includes("gate") || name.includes("merlon") || name.includes("step")) {
      mesh.material = stoneMat;
    }
    mesh.receiveShadows = true;
  }
  addShadow(castle.meshes);

  colliderBox(scene, "castleWallN", new Vector3(0, 3.4, -16.5), new Vector3(30, 6.8, 1.8), cameraBlockers);
  colliderBox(scene, "castleWallE", new Vector3(16.5, 3.4, -4), new Vector3(1.8, 6.8, 26), cameraBlockers);
  colliderBox(scene, "castleWallW", new Vector3(-16.5, 3.4, -4), new Vector3(1.8, 6.8, 26), cameraBlockers);
  colliderBox(scene, "castleWallSL", new Vector3(-10.2, 3.4, 8.2), new Vector3(12, 6.8, 1.8), cameraBlockers);
  colliderBox(scene, "castleWallSR", new Vector3(10.2, 3.4, 8.2), new Vector3(12, 6.8, 1.8), cameraBlockers);
  colliderBox(scene, "keepWallN", new Vector3(0, 7, -4.9), new Vector3(10.4, 14, 0.8), cameraBlockers);
  colliderBox(scene, "keepWallE", new Vector3(4.9, 7, 0), new Vector3(0.8, 14, 10.4), cameraBlockers);
  colliderBox(scene, "keepWallW", new Vector3(-4.9, 7, 0), new Vector3(0.8, 14, 10.4), cameraBlockers);
  colliderBox(scene, "keepWallSL", new Vector3(-3.3, 7, 4.9), new Vector3(3.8, 14, 0.8), cameraBlockers);
  colliderBox(scene, "keepWallSR", new Vector3(3.3, 7, 4.9), new Vector3(3.8, 14, 0.8), cameraBlockers);

  const buildings: Array<{ file: string; name: string; x: number; z: number; yaw: number; scale?: number }> = [
    { file: "House_1.glb", name: "houseWest", x: -22, z: 6, yaw: 0.4 },
    { file: "House_2.glb", name: "houseEast", x: 22, z: 4, yaw: -0.5 },
    { file: "House_4.glb", name: "cottage", x: -18, z: 20, yaw: 0.2 },
    { file: "Inn.glb", name: "inn", x: 20, z: 18, yaw: -0.3 },
    { file: "Blacksmith.glb", name: "blacksmith", x: 18, z: -10, yaw: -1.2 },
    { file: "Stable.glb", name: "barracks", x: -20, z: -12, yaw: 1.1 },
    { file: "Sawmill.glb", name: "sawmill", x: 28, z: -22, yaw: -0.4 },
    { file: "Mill.glb", name: "windmill", x: -30, z: -24, yaw: 0.6 },
    { file: "Bell_Tower.glb", name: "bellTower", x: 8, z: 24, yaw: 0 },
    { file: "Well.glb", name: "well", x: 5, z: 16, yaw: 0, scale: PROP_SCALE },
    { file: "MarketStand_1.glb", name: "marketA", x: -4, z: 18, yaw: 0.2, scale: PROP_SCALE },
    { file: "MarketStand_2.glb", name: "marketB", x: -7.2, z: 17.2, yaw: -0.3, scale: PROP_SCALE },
    { file: "Gazebo.glb", name: "gazebo", x: 12, z: 28, yaw: 0.4 },
  ];

  let millBlades: TransformNode | null = null;
  for (const spec of buildings) {
    const model = await instantiateModel(scene, spec.file, spec.name, { scale: spec.scale ?? VILLAGE_SCALE });
    place(model, spec.x, spec.z, spec.yaw, heightAt);
    addShadow(model.meshes);
    if (spec.file.startsWith("House") || spec.file === "Inn.glb" || spec.file === "Blacksmith.glb" || spec.file === "Stable.glb" || spec.file === "Sawmill.glb" || spec.file === "Mill.glb") {
      const bounds = modelBounds(model.meshes);
      const size = bounds.max.subtract(bounds.min);
      colliderBox(
        scene,
        `${spec.name}Collider`,
        new Vector3((bounds.min.x + bounds.max.x) / 2, (bounds.min.y + bounds.max.y) / 2, (bounds.min.z + bounds.max.z) / 2),
        new Vector3(Math.max(2.4, size.x * 0.82), Math.max(3, size.y), Math.max(2.4, size.z * 0.82)),
        cameraBlockers,
      );
    }
    if (spec.file === "Mill.glb") {
      millBlades = model.root.getChildTransformNodes().find((node) => node.name.includes("Mill_Blades")) ?? null;
      if (!millBlades) {
        const bladeMesh = model.meshes.find((mesh) => mesh.name.includes("Mill_Blades") || mesh.name.includes("Blade"));
        millBlades = bladeMesh ?? null;
      }
    }
  }

  const lodgeLevels: LoadedModel[] = [];
  for (const [index, file] of ["House_3.glb", "House_1.glb", "House_2.glb"].entries()) {
    const model = await instantiateModel(scene, file, `lodgeLevel${index + 1}`, { scale: VILLAGE_SCALE });
    place(model, -14, 12, 0.15, heightAt);
    addShadow(model.meshes);
    lodgeLevels.push(model);
  }
  const lodgeCollider = colliderBox(scene, "lodgeCollider", new Vector3(-14, heightAt(-14, 12) + 3, 12), new Vector3(7, 6.5, 7), cameraBlockers);
  const fitLodgeCollider = (level: number) => {
    const model = lodgeLevels[level - 1];
    if (!model) {
      return;
    }
    const bounds = modelBounds(model.meshes);
    const size = bounds.max.subtract(bounds.min);
    lodgeCollider.scaling.set(1, 1, 1);
    lodgeCollider.position.set((bounds.min.x + bounds.max.x) / 2, (bounds.min.y + bounds.max.y) / 2, (bounds.min.z + bounds.max.z) / 2);
    // The box was created at 7 x 6.5 x 7, so scale it to the active lodge.
    lodgeCollider.scaling.set(Math.max(2.4, size.x * 0.82) / 7, Math.max(3, size.y) / 6.5, Math.max(2.4, size.z * 0.82) / 7);
    lodgeCollider.computeWorldMatrix(true);
    lodgeCollider.refreshBoundingInfo();
  };
  const setLodgeLevel = (level: number) => {
    lodgeLevels.forEach((model, index) => {
      model.root.setEnabled(index === level - 1);
    });
    fitLodgeCollider(level);
  };
  setLodgeLevel(1);

  const props: Array<{ file: string; name: string; x: number; z: number; yaw: number }> = [
    { file: "Cart.glb", name: "cart", x: 3.5, z: 20, yaw: 0.8 },
    { file: "Barrel.glb", name: "barrelA", x: 16.2, z: -7.5, yaw: 0 },
    { file: "Barrel.glb", name: "barrelB", x: 16.8, z: -7.1, yaw: 0.4 },
    { file: "Crate.glb", name: "crateA", x: -12, z: 15, yaw: 0.3 },
    { file: "Hay.glb", name: "hayA", x: -26, z: -18, yaw: 0.2 },
    { file: "Hay.glb", name: "hayB", x: -27.2, z: -17.2, yaw: 1.1 },
    { file: "Bench_1.glb", name: "bench", x: 2, z: 14, yaw: 1.4 },
    { file: "Bonfire_Lit.glb", name: "bonfire", x: 9, z: 13, yaw: 0 },
    { file: "Cauldron.glb", name: "cauldron", x: 16.5, z: -12, yaw: 0.2 },
    { file: "Bags.glb", name: "bags", x: -5.5, z: 19, yaw: 0.5 },
  ];
  for (const spec of props) {
    const model = await instantiateModel(scene, spec.file, spec.name, { scale: PROP_SCALE });
    place(model, spec.x, spec.z, spec.yaw, heightAt);
    addShadow(model.meshes);
  }

  for (let i = 0; i < 18; i += 1) {
    const side = i < 9 ? -1 : 1;
    const z = 8 + (i % 9) * 2.1;
    const model = await instantiateModel(scene, "Fence.glb", `fence${i}`, { scale: PROP_SCALE });
    place(model, side * 8.5, z, side > 0 ? Math.PI / 2 : -Math.PI / 2, heightAt);
  }

  const treeFiles = ["CommonTree_1.glb", "CommonTree_2.glb", "CommonTree_3.glb", "PineTree_1.glb", "PineTree_2.glb", "BirchTree_1.glb", "BirchTree_3.glb"];
  const treeTemplates: LoadedModel[] = [];
  for (const file of treeFiles) {
    treeTemplates.push(await instantiateModel(scene, file, `treeSrc_${file}`, { scale: TREE_SCALE }));
    treeTemplates[treeTemplates.length - 1].root.setEnabled(false);
  }
  for (let i = 0; i < 70; i += 1) {
    const angle = (i / 70) * Math.PI * 2 + hash(i, 3) * 0.4;
    const radius = 38 + hash(i, 8) * 42;
    const x = Math.cos(angle) * radius + (hash(i, 1) - 0.5) * 8;
    const z = Math.sin(angle) * radius + (hash(i, 2) - 0.5) * 8;
    if (Math.hypot(x, z - 18) < 16) {
      continue;
    }
    const template = treeTemplates[i % treeTemplates.length];
    const clone = template.root.clone(`tree${i}`, null);
    if (!clone) {
      continue;
    }
    clone.setEnabled(true);
    const scale = TREE_SCALE * (0.78 + hash(i, 4) * 0.5);
    clone.scaling.setAll(scale);
    clone.position.set(x, heightAt(x, z), z);
    clone.rotation.y = hash(i, 5) * Math.PI * 2;
    snapToGround(clone, clone.getChildMeshes(), heightAt(x, z));
    for (const mesh of clone.getChildMeshes()) {
      mesh.receiveShadows = true;
      if (i < 28) {
        shadows.addShadowCaster(mesh);
      }
    }
  }

  const bushFiles = ["Bush_1.glb", "Bush_2.glb", "BushBerries_1.glb", "Plant_1.glb", "Plant_2.glb"];
  for (let i = 0; i < 36; i += 1) {
    const file = bushFiles[i % bushFiles.length];
    const model = await instantiateModel(scene, file, `bush${i}`, { scale: BUSH_SCALE * (0.8 + hash(i, 9) * 0.6) });
    const x = (hash(i, 11) - 0.5) * 70;
    const z = (hash(i, 12) - 0.5) * 70;
    if (Math.hypot(x, z) < 18 || (Math.abs(x) < 4 && z > 6)) {
      model.root.setEnabled(false);
      continue;
    }
    place(model, x, z, hash(i, 13) * Math.PI * 2, heightAt);
  }

  const rockFiles = ["NatureRock_1.glb", "NatureRock_2.glb", "NatureRock_3.glb", "NatureRock_Moss_1.glb", "NatureRock_Moss_2.glb"];
  for (let i = 0; i < 22; i += 1) {
    const model = await instantiateModel(scene, rockFiles[i % rockFiles.length], `rock${i}`, { scale: 1.1 + hash(i, 14) });
    const angle = hash(i, 15) * Math.PI * 2;
    const radius = 24 + hash(i, 16) * 50;
    place(model, Math.cos(angle) * radius, Math.sin(angle) * radius, hash(i, 17) * 6, heightAt);
    addShadow(model.meshes);
  }

  for (let i = 0; i < 8; i += 1) {
    const model = await instantiateModel(scene, "NatureRock_3.glb", `mountain${i}`, { scale: 18 + hash(i, 18) * 10 });
    const angle = (i / 8) * Math.PI * 2 + 0.2;
    const radius = 108;
    place(model, Math.cos(angle) * radius, Math.sin(angle) * radius, angle, heightAt, -2);
  }

  const grassSource = await instantiateModel(scene, "Grass_2.glb", "grassSource", { scale: GRASS_SCALE });
  const grassMesh = grassSource.meshes[0] as Mesh | undefined;
  let grassMatrices: Float32Array | null = null;
  let grassCount = 0;
  if (grassMesh) {
    grassSource.root.setEnabled(true);
    grassMesh.setEnabled(true);
    grassMesh.parent = null;
    grassCount = 520;
    grassMatrices = new Float32Array(grassCount * 16);
    const matrix = Matrix.Identity();
    let written = 0;
    for (let i = 0; i < grassCount; i += 1) {
      const x = (hash(i, 21) - 0.5) * 120;
      const z = (hash(i, 22) - 0.5) * 120;
      if (Math.abs(x) < 4.2 && z > 6 && z < 46) {
        continue;
      }
      if (Math.hypot(x + 14, z - 12) < 6 || Math.hypot(x, z) < 20) {
        continue;
      }
      const scale = GRASS_SCALE * (0.7 + hash(i, 23) * 0.7);
      Matrix.Compose(
        new Vector3(scale, scale, scale),
        Quaternion.FromEulerAngles(0, hash(i, 24) * Math.PI * 2, 0),
        new Vector3(x, heightAt(x, z), z),
      ).copyToArray(grassMatrices, written * 16);
      written += 1;
    }
    grassCount = written;
    grassMesh.thinInstanceSetBuffer("matrix", grassMatrices, 16, true);
    grassMesh.receiveShadows = true;
    void matrix;
  }
  grassSource.root.setEnabled(false);

  const flowerSource = await instantiateModel(scene, "Flowers.glb", "flowerSource", { scale: 0.9 });
  const flowerMesh = flowerSource.meshes[0] as Mesh | undefined;
  if (flowerMesh) {
    flowerMesh.parent = null;
    const count = 160;
    const matrices = new Float32Array(count * 16);
    for (let i = 0; i < count; i += 1) {
      const x = (hash(i, 31) - 0.5) * 70;
      const z = (hash(i, 32) - 0.5) * 70;
      Matrix.Compose(
        new Vector3(0.9, 0.9, 0.9),
        Quaternion.FromEulerAngles(0, hash(i, 33) * 6, 0),
        new Vector3(x, heightAt(x, z), z),
      ).copyToArray(matrices, i * 16);
    }
    flowerMesh.thinInstanceSetBuffer("matrix", matrices, 16, true);
  }
  flowerSource.root.setEnabled(false);

  const woodPile = await instantiateModel(scene, "Crate.glb", "woodPile", { scale: PROP_SCALE * 1.3 });
  place(woodPile, -8, 26, 0.4, heightAt);
  const stonePile = await instantiateModel(scene, "NatureRock_2.glb", "stonePile", { scale: 1.8 });
  place(stonePile, 8, 27, 0.2, heightAt);
  const woodMarker = MeshBuilder.CreateBox("woodMarker", { size: 0.2 }, scene);
  woodMarker.isVisible = false;
  woodMarker.position.set(-8, heightAt(-8, 26) + 0.6, 26);
  const stoneMarker = MeshBuilder.CreateBox("stoneMarker", { size: 0.2 }, scene);
  stoneMarker.isVisible = false;
  stoneMarker.position.set(8, heightAt(8, 27) + 0.6, 27);

  interactables.push(
    { id: "wood", name: "Timber pile", kind: "resource", position: woodMarker.position.clone(), radius: 3.2, resource: "wood", amount: 18, mesh: woodMarker },
    { id: "stone", name: "Cut stone", kind: "resource", position: stoneMarker.position.clone(), radius: 3.2, resource: "stone", amount: 14, mesh: stoneMarker },
    { id: "lodge", name: "Timber Lodge", kind: "building", position: new Vector3(-14, heightAt(-14, 12), 12), radius: 6 },
    { id: "keep", name: "Sunhold Keep", kind: "building", position: new Vector3(0, heightAt(0, 10), 10), radius: 7 },
    { id: "mason", name: "Blacksmith", kind: "building", position: new Vector3(18, heightAt(18, -10), -10), radius: 6 },
    { id: "gate", name: "Sun Gate", kind: "building", position: new Vector3(0, heightAt(0, 12), 12), radius: 5 },
    { id: "mill", name: "Windmill", kind: "building", position: new Vector3(-30, heightAt(-30, -24), -24), radius: 6 },
    { id: "barracks", name: "Barracks", kind: "building", position: new Vector3(-20, heightAt(-20, -12), -12), radius: 6 },
  );

  const villagers = [
    { file: "Ranger.glb", name: "ranger", x: -3, z: 17, yaw: 0.4 },
    { file: "Monk.glb", name: "monk", x: 6.5, z: 15, yaw: -0.8 },
    { file: "Cleric.glb", name: "cleric", x: 1.5, z: 22, yaw: 3.0 },
  ];
  for (const spec of villagers) {
    const model = await instantiateModel(scene, spec.file, spec.name, { scale: 0.64 });
    place(model, spec.x, spec.z, spec.yaw, heightAt);
    const idle = model.animationGroups.find((group) => group.name.endsWith("Idle")) ?? model.animationGroups[0];
    idle?.start(true);
    addShadow(model.meshes);
  }

  const update = (time: number, cameraPosition: Vector3, grassEnabled: boolean) => {
    if (millBlades) {
      millBlades.rotation.z = time * 0.7;
    }
    if (grassMesh && grassMatrices) {
      grassMesh.setEnabled(grassEnabled);
      if (grassEnabled) {
        const sway = Math.sin(time * 1.4) * 0.08;
        for (let i = 0; i < grassCount; i += 1) {
          const base = i * 16;
          const x = grassMatrices[base + 12];
          const z = grassMatrices[base + 14];
          if (Math.hypot(x - cameraPosition.x, z - cameraPosition.z) > 48) {
            continue;
          }
          grassMatrices[base + 1] = sway * (0.4 + (i % 5) * 0.1);
        }
        grassMesh.thinInstanceBufferUpdated("matrix");
      }
    }
  };

  return {
    interactables,
    shadowCasters,
    cameraBlockers,
    ground,
    millBlades,
    grass: grassMesh ?? null,
    grassMatrices,
    grassCount,
    setLodgeLevel,
    lodgeCollider,
    update,
    heightAt,
  };
}
