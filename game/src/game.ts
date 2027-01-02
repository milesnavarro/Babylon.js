import {
  Color3,
  Color4,
  DefaultRenderingPipeline,
  DirectionalLight,
  Engine,
  HemisphericLight,
  ImageProcessingConfiguration,
  Ray,
  Scene,
  ShadowGenerator,
  UniversalCamera,
  Vector3,
  type AbstractEngine,
} from "@babylonjs/core";
import { WebGPUEngine } from "@babylonjs/core/Engines/webgpuEngine";
import "@babylonjs/core/Collisions/collisionCoordinator";
import "@babylonjs/core/Lights/Shadows/shadowGeneratorSceneComponent";
import { HDRCubeTexture } from "@babylonjs/core/Materials/Textures/hdrCubeTexture";
import { Hud } from "./hud";
import { Player } from "./player";
import { buildWorld, terrainHeight, type Interactable } from "./world";

const WALK_SPEED = 4.6;
const RUN_SPEED = 7.4;
const JUMP_SPEED = 7.2;
const GRAVITY = 22;
const LOOK_HEIGHT = 1.42;

type Resources = {
  wood: number;
  stone: number;
  lodgeLevel: number;
};

type Quality = "low" | "medium" | "high";

const UPGRADE_COSTS = [
  { wood: 24, stone: 16 },
  { wood: 40, stone: 28 },
];

async function createEngine(canvas: HTMLCanvasElement): Promise<AbstractEngine> {
  if (await WebGPUEngine.IsSupportedAsync) {
    const gpu = new WebGPUEngine(canvas, { antialias: true, adaptToDeviceRatio: true });
    await gpu.initAsync();
    return gpu;
  }
  return new Engine(canvas, true, { preserveDrawingBuffer: true, stencil: true, adaptToDeviceRatio: true });
}

export async function startGame(canvas: HTMLCanvasElement): Promise<void> {
  const hud = new Hud();
  hud.setLoading("Raising the village…");

  const engine = await createEngine(canvas);
  const scene = new Scene(engine);
  scene.clearColor = new Color4(0.55, 0.68, 0.78, 1);
  scene.collisionsEnabled = true;
  scene.gravity = new Vector3(0, -GRAVITY, 0);
  scene.fogMode = Scene.FOGMODE_EXP2;
  scene.fogDensity = 0.0048;
  scene.fogColor = new Color3(0.7, 0.74, 0.72);
  scene.imageProcessingConfiguration.toneMappingEnabled = true;
  scene.imageProcessingConfiguration.toneMappingType = ImageProcessingConfiguration.TONEMAPPING_ACES;
  scene.imageProcessingConfiguration.exposure = 1.05;
  scene.imageProcessingConfiguration.contrast = 1.12;

  const hdr = new HDRCubeTexture("/__cursor/assets/hdri/sky_2k.hdr", scene, 256);
  scene.environmentTexture = hdr;
  scene.environmentIntensity = 0.55;
  const skybox = scene.createDefaultSkybox(hdr, true, 800, 0.15);
  if (skybox) {
    skybox.isPickable = false;
  }

  const hemi = new HemisphericLight("hemi", new Vector3(0.2, 1, 0.15), scene);
  hemi.intensity = 0.42;
  hemi.groundColor = new Color3(0.22, 0.24, 0.2);
  hemi.diffuse = new Color3(0.72, 0.8, 0.9);

  const sun = new DirectionalLight("sun", new Vector3(-0.45, -1, 0.35), scene);
  sun.position = new Vector3(40, 55, -24);
  sun.intensity = 3.1;
  sun.diffuse = new Color3(1, 0.9, 0.74);
  sun.shadowMinZ = 1;
  sun.shadowMaxZ = 140;

  const shadows = new ShadowGenerator(2048, sun);
  shadows.usePercentageCloserFiltering = true;
  shadows.filteringQuality = ShadowGenerator.QUALITY_MEDIUM;
  shadows.bias = 0.004;
  shadows.darkness = 0.35;

  const freeCamera = new UniversalCamera("camera", new Vector3(0, 3, 34), scene);
  freeCamera.minZ = 0.12;
  freeCamera.maxZ = 500;
  freeCamera.fov = 0.8;
  freeCamera.inputs.clear();
  scene.activeCamera = freeCamera;

  const pipeline = new DefaultRenderingPipeline("pipeline", true, scene, [freeCamera]);
  pipeline.fxaaEnabled = true;
  pipeline.bloomEnabled = true;
  pipeline.bloomThreshold = 0.78;
  pipeline.bloomWeight = 0.16;
  pipeline.bloomKernel = 48;
  pipeline.imageProcessingEnabled = true;

  const world = await buildWorld(scene, shadows);
  const spawn = new Vector3(0, terrainHeight(0, 38) + 0.95, 38);
  const player = new Player(scene, spawn);
  await player.load(scene);
  for (const mesh of player.shadowCasters()) {
    shadows.addShadowCaster(mesh);
  }

  const resources: Resources = { wood: 36, stone: 28, lodgeLevel: 1 };
  let yaw = 0;
  let pitch = 0.18;
  let distance = 6.6;
  const STAND_HEIGHT = 0.95;
  let started = false;
  let dragging = false;
  let quality: Quality = "medium";
  let jumpQueued = false;
  let moveYaw = 0;
  let wasMoving = false;
  let pointerOverCanvas = false;
  const keys = new Set<string>();

  const refreshHud = () => {
    hud.setResources({
      wood: resources.wood,
      stone: resources.stone,
      lodgeLevel: resources.lodgeLevel,
    });
  };
  refreshHud();
  hud.setLoading(null);

  const applyQuality = (next: Quality) => {
    quality = next;
    pipeline.bloomEnabled = next !== "low";
    shadows.getShadowMap()?.resize(next === "high" ? 4096 : next === "medium" ? 2048 : 1024);
    scene.fogDensity = next === "low" ? 0.01 : 0.0075;
    hud.setQuality(next);
  };
  applyQuality("medium");
  hud.onQuality = applyQuality;

  const nearestInteractable = (): Interactable | null => {
    let best: Interactable | null = null;
    let bestDist = Infinity;
    for (const item of world.interactables) {
      if (item.kind === "resource" && item.mesh && !item.mesh.isEnabled()) {
        continue;
      }
      const dist = Math.hypot(player.position.x - item.position.x, player.position.z - item.position.z);
      if (dist <= item.radius && dist < bestDist) {
        best = item;
        bestDist = dist;
      }
    }
    return best;
  };

  const panelFor = (item: Interactable) => {
    if (item.kind === "resource") {
      return {
        kicker: "Supplies",
        title: item.name,
        body: `Gather ${item.amount ?? 0} ${item.resource} for the keep stores.`,
        showUpgrade: false,
        canUpgrade: false,
      };
    }
    if (item.id === "lodge") {
      const next = UPGRADE_COSTS[resources.lodgeLevel - 1];
      if (!next) {
        return {
          kicker: "Village workshop",
          title: "Timber Lodge",
          body: "The lodge is fully raised. A larger hall, stone footing, and a finished roof mark the last level.",
          showUpgrade: false,
          canUpgrade: false,
        };
      }
      const canUpgrade = resources.wood >= next.wood && resources.stone >= next.stone;
      return {
        kicker: `Level ${resources.lodgeLevel}`,
        title: "Timber Lodge",
        body: "Spend wood and stone to raise the lodge. Each level replaces the hall with a larger building.",
        cost: `Upgrade cost: ${next.wood} wood, ${next.stone} stone`,
        showUpgrade: true,
        canUpgrade,
      };
    }
    const copy: Record<string, { kicker: string; title: string; body: string }> = {
      mason: {
        kicker: "Forge",
        title: "Blacksmith",
        body: "The forge is lit. This shop can be inspected, and the Timber Lodge remains the building you can upgrade.",
      },
      keep: {
        kicker: "Seat of the ward",
        title: "Sunhold Keep",
        body: "Walk the gate road, enter the yard, and look through the keep hall. The village grows around this fortress.",
      },
      gate: {
        kicker: "Outer defense",
        title: "Sun Gate",
        body: "The gate stands open to the village road. The walls keep the inner ward closed.",
      },
      mill: {
        kicker: "Village industry",
        title: "Windmill",
        body: "The sails turn over the western fields. Grain and timber both feed the settlement.",
      },
      barracks: {
        kicker: "Garrison",
        title: "Barracks",
        body: "The stable yard now serves as the village barracks. Troops can be raised here in a later chapter.",
      },
    };
    const text = copy[item.id] ?? copy.keep;
    return { ...text, showUpgrade: false, canUpgrade: false };
  };

  const tryInteract = () => {
    const item = nearestInteractable();
    if (!item) {
      return;
    }
    if (item.kind === "resource" && item.resource && item.amount && item.mesh) {
      resources[item.resource] += item.amount;
      item.mesh.setEnabled(false);
      const pileName = item.resource === "wood" ? "woodPile" : "stonePile";
      scene.getTransformNodeByName(pileName)?.setEnabled(false);
      refreshHud();
      hud.setPrompt(`Gathered ${item.amount} ${item.resource}`);
      return;
    }
    hud.openPanel(panelFor(item));
    hud.setPrompt(null);
    document.exitPointerLock?.();
  };

  const tryUpgrade = () => {
    const next = UPGRADE_COSTS[resources.lodgeLevel - 1];
    if (!next) {
      return;
    }
    if (resources.wood < next.wood || resources.stone < next.stone) {
      hud.openPanel(panelFor(world.interactables.find((item) => item.id === "lodge")!));
      return;
    }
    resources.wood -= next.wood;
    resources.stone -= next.stone;
    resources.lodgeLevel += 1;
    world.setLodgeLevel(resources.lodgeLevel);
    const lodge = world.lodgeCollider;
    const dx = player.position.x - lodge.position.x;
    const dz = player.position.z - lodge.position.z;
    const halfX = (lodge.getBoundingInfo().boundingBox.extendSizeWorld.x ?? 3.5) + 0.6;
    const halfZ = (lodge.getBoundingInfo().boundingBox.extendSizeWorld.z ?? 3.5) + 0.6;
    if (Math.abs(dx) < halfX && Math.abs(dz) < halfZ) {
      if (halfX - Math.abs(dx) < halfZ - Math.abs(dz)) {
        player.position.x = lodge.position.x + Math.sign(dx || 1) * halfX;
      } else {
        player.position.z = lodge.position.z + Math.sign(dz || 1) * halfZ;
      }
    }
    refreshHud();
    hud.openPanel(panelFor(world.interactables.find((item) => item.id === "lodge")!));
    document.exitPointerLock?.();
  };

  const beginPlay = () => {
    started = true;
    hud.hideTitle();
    canvas.focus();
    void canvas.requestPointerLock?.();
  };
  hud.onStart = beginPlay;
  if (new URLSearchParams(window.location.search).has("play")) {
    beginPlay();
  }
  hud.onUpgrade = tryUpgrade;
  hud.onClose = () => hud.closePanel();

  window.addEventListener("keydown", (event) => {
    keys.add(event.code);
    if (event.code === "Space") {
      event.preventDefault();
      if (!event.repeat) {
        jumpQueued = true;
      }
    }
    if (!started) {
      return;
    }
    if (event.code === "KeyE") {
      if (hud.panelOpen) {
        hud.closePanel();
      } else {
        tryInteract();
      }
    }
    if (event.code === "Escape") {
      hud.closePanel();
    }
  });
  window.addEventListener("keyup", (event) => {
    keys.delete(event.code);
  });
  canvas.addEventListener("click", () => {
    if (started) {
      void canvas.requestPointerLock?.();
    }
  });
  canvas.addEventListener("mousedown", () => {
    dragging = true;
  });
  window.addEventListener("mouseup", () => {
    dragging = false;
  });
  canvas.addEventListener("pointerenter", () => {
    pointerOverCanvas = true;
  });
  canvas.addEventListener("pointerleave", () => {
    pointerOverCanvas = false;
  });
  window.addEventListener("mousemove", (event) => {
    if (!started || hud.panelOpen) {
      return;
    }
    const locked = document.pointerLockElement === canvas;
    if (!locked && !dragging && !pointerOverCanvas) {
      return;
    }
    if (!locked && event.target instanceof Element && event.target.closest("#hud")) {
      return;
    }
    const dx = Math.max(-48, Math.min(48, event.movementX));
    const dy = Math.max(-48, Math.min(48, event.movementY));
    yaw += dx * 0.0034;
    pitch += dy * 0.0026;
    pitch = Math.max(-0.35, Math.min(0.85, pitch));
  });
  canvas.addEventListener("wheel", (event) => {
    distance = Math.max(3.8, Math.min(12.5, distance + event.deltaY * 0.012));
  }, { passive: true });

  const updateCamera = () => {
    const target = player.position.add(new Vector3(0, LOOK_HEIGHT, 0));
    const offset = new Vector3(
      Math.sin(yaw) * Math.cos(pitch) * distance,
      Math.sin(pitch) * distance + 0.35,
      Math.cos(yaw) * Math.cos(pitch) * distance,
    );
    const desired = target.add(offset);
    const direction = desired.subtract(target);
    const rayDistance = direction.length();
    const ray = new Ray(target, direction.normalize(), rayDistance);
    const hit = scene.pickWithRay(ray, (mesh) => {
      const label = mesh.name.toLowerCase();
      if (
        mesh === player.collider ||
        label === "terrain" ||
        label.includes("road") ||
        label.includes("grass") ||
        label.includes("flower") ||
        label.includes("plant") ||
        label.includes("sky")
      ) {
        return false;
      }
      return mesh.isPickable && mesh.isEnabled() && mesh.name !== "terrain";
    });
    let goal = desired;
    if (hit?.hit && hit.distance > 0.35) {
      const safe = Math.max(1.4, hit.distance - 0.35);
      goal = target.add(direction.scale(safe));
    }
    goal.y = Math.max(goal.y, world.heightAt(goal.x, goal.z) + 1.15);
    freeCamera.position.copyFrom(goal);
    freeCamera.setTarget(target);
  };

  scene.onBeforeRenderObservable.add(() => {
    const dt = Math.min(engine.getDeltaTime() / 1000, 0.05);
    const time = performance.now() / 1000;
    world.update(time, freeCamera.position, quality !== "low");

    if (!started) {
      yaw += dt * 0.05;
      updateCamera();
      player.syncVisual(dt, false, false);
      hud.setPerf(engine.getFps(), quality);
      return;
    }

    const inputX = (keys.has("KeyD") ? 1 : 0) - (keys.has("KeyA") ? 1 : 0);
    const inputZ = (keys.has("KeyW") ? 1 : 0) - (keys.has("KeyS") ? 1 : 0);
    const moving = !hud.panelOpen && (inputX !== 0 || inputZ !== 0);
    const running = moving && (keys.has("ShiftLeft") || keys.has("ShiftRight"));
    if (moving && !wasMoving) {
      moveYaw = yaw;
    }
    wasMoving = moving;

    const forward = new Vector3(Math.sin(moveYaw + Math.PI), 0, Math.cos(moveYaw + Math.PI));
    const right = new Vector3(-Math.cos(moveYaw), 0, Math.sin(moveYaw));
    const wish = forward.scale(inputZ).add(right.scale(inputX));
    if (wish.lengthSquared() > 0) {
      wish.normalize();
      player.facing = Math.atan2(wish.x, wish.z);
    }

    const speed = hud.panelOpen ? 0 : running ? RUN_SPEED : WALK_SPEED;
    player.velocity.x = wish.x * speed;
    player.velocity.z = wish.z * speed;
    player.velocity.y -= GRAVITY * dt;

    if (!hud.panelOpen && jumpQueued && player.grounded) {
      player.velocity.y = JUMP_SPEED;
      player.grounded = false;
    }
    jumpQueued = false;

    player.collider.moveWithCollisions(player.velocity.scale(dt));
    const floor = world.heightAt(player.position.x, player.position.z) + STAND_HEIGHT;
    if (player.velocity.y <= 0 && player.position.y <= floor + 0.12) {
      player.position.y = floor;
      player.velocity.y = 0;
      player.grounded = true;
    } else if (player.position.y < floor) {
      player.position.y = floor;
      player.velocity.y = 0;
      player.grounded = true;
    } else {
      player.grounded = false;
    }

    if (player.position.y < -4) {
      player.position.copyFrom(spawn);
      player.velocity.setAll(0);
    }

    player.syncVisual(dt, moving, running);
    updateCamera();
    hud.setPerf(engine.getFps(), quality);

    if (!hud.panelOpen) {
      const item = nearestInteractable();
      if (item?.kind === "resource") {
        hud.setPrompt(`Press <kbd>E</kbd> to gather ${item.resource}`);
      } else if (item) {
        hud.setPrompt(`Press <kbd>E</kbd> to inspect ${item.name}`);
      } else {
        hud.setPrompt(null);
      }
    }
  });

  engine.runRenderLoop(() => {
    scene.render();
  });
  window.addEventListener("resize", () => {
    engine.resize();
  });
}
