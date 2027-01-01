import {
  AbstractMesh,
  AnimationGroup,
  AssetContainer,
  Scene,
  SceneLoader,
  TransformNode,
  Vector3,
} from "@babylonjs/core";
import "@babylonjs/loaders/glTF";

export type LoadedModel = {
  root: TransformNode;
  meshes: AbstractMesh[];
  animationGroups: AnimationGroup[];
};

const cache = new Map<string, AssetContainer>();

export async function loadContainer(scene: Scene, file: string): Promise<AssetContainer> {
  const cached = cache.get(file);
  if (cached) {
    return cached;
  }
  const container = await SceneLoader.LoadAssetContainerAsync("/__cursor/assets/models/", file, scene);
  cache.set(file, container);
  return container;
}

export async function instantiateModel(
  scene: Scene,
  file: string,
  name: string,
  options?: { scale?: number; receiveShadows?: boolean; pickable?: boolean },
): Promise<LoadedModel> {
  const container = await loadContainer(scene, file);
  const instance = container.instantiateModelsToScene((source) => `${name}_${source}`, false, {
    doNotInstantiate: true,
  });
  const root = new TransformNode(name, scene);
  for (const node of instance.rootNodes) {
    node.parent = root;
  }
  const scale = options?.scale ?? 1;
  root.scaling.setAll(scale);
  const meshes = root.getChildMeshes();
  for (const mesh of meshes) {
    mesh.receiveShadows = options?.receiveShadows ?? true;
    mesh.isPickable = options?.pickable ?? true;
    mesh.checkCollisions = false;
  }
  return { root, meshes, animationGroups: instance.animationGroups };
}

export function modelBounds(meshes: AbstractMesh[]): { min: Vector3; max: Vector3 } {
  let min = new Vector3(Number.POSITIVE_INFINITY, Number.POSITIVE_INFINITY, Number.POSITIVE_INFINITY);
  let max = new Vector3(Number.NEGATIVE_INFINITY, Number.NEGATIVE_INFINITY, Number.NEGATIVE_INFINITY);
  for (const mesh of meshes) {
    mesh.computeWorldMatrix(true);
    const box = mesh.getBoundingInfo().boundingBox;
    min = Vector3.Minimize(min, box.minimumWorld);
    max = Vector3.Maximize(max, box.maximumWorld);
  }
  return { min, max };
}

export function modelSize(meshes: AbstractMesh[]): Vector3 {
  const bounds = modelBounds(meshes);
  return bounds.max.subtract(bounds.min);
}

export function snapToGround(root: TransformNode, meshes: AbstractMesh[], groundY: number): void {
  root.computeWorldMatrix(true);
  const bounds = modelBounds(meshes);
  if (!Number.isFinite(bounds.min.y)) {
    root.position.y = groundY;
    return;
  }
  root.position.y += groundY - bounds.min.y;
}

export function findAnimation(groups: AnimationGroup[], suffix: string): AnimationGroup | undefined {
  return groups.find((group) => group.name.endsWith(suffix) || group.name.endsWith(`|${suffix}`));
}
