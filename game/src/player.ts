import {
  AbstractMesh,
  AnimationGroup,
  Mesh,
  MeshBuilder,
  Scene,
  TransformNode,
  Vector3,
} from "@babylonjs/core";
import { findAnimation, instantiateModel, modelBounds } from "./assets";

const CHARACTER_SCALE = 0.74;

export class Player {
  public readonly collider: Mesh;
  public readonly root: TransformNode;
  public velocity = new Vector3(0, 0, 0);
  public grounded = false;
  public facing = Math.PI;
  public ready = false;

  private visual: TransformNode | null = null;
  private meshes: AbstractMesh[] = [];
  private idle: AnimationGroup | null = null;
  private walk: AnimationGroup | null = null;
  private run: AnimationGroup | null = null;
  private jump: AnimationGroup | null = null;
  private current: "idle" | "walk" | "run" | "jump" = "idle";
  private displayFacing = Math.PI;

  public constructor(scene: Scene, spawn: Vector3) {
    this.collider = MeshBuilder.CreateBox("playerCollider", { width: 0.7, height: 1.85, depth: 0.7 }, scene);
    this.collider.isVisible = false;
    this.collider.isPickable = false;
    this.collider.position.copyFrom(spawn);
    this.collider.checkCollisions = true;
    this.collider.ellipsoid = new Vector3(0.38, 0.92, 0.38);
    this.collider.ellipsoidOffset = new Vector3(0, 0.92, 0);

    this.root = new TransformNode("warden", scene);
    this.root.position.copyFrom(spawn);
  }

  public async load(scene: Scene): Promise<void> {
    const model = await instantiateModel(scene, "Warrior.glb", "warrior", {
      scale: CHARACTER_SCALE,
      pickable: false,
    });
    this.visual = model.root;
    this.visual.parent = this.root;
    this.visual.position.y = 0;
    this.meshes = model.meshes;
    this.root.computeWorldMatrix(true);
    const bounds = modelBounds(this.meshes);
    const feetOffset = bounds.min.y - this.root.position.y;
    this.visual.position.y = -0.92 - feetOffset;
    for (const mesh of this.meshes) {
      mesh.isPickable = false;
      mesh.receiveShadows = true;
    }

    this.idle = findAnimation(model.animationGroups, "Idle_Weapon") ?? findAnimation(model.animationGroups, "Idle") ?? null;
    this.walk = findAnimation(model.animationGroups, "Walk") ?? null;
    this.run = findAnimation(model.animationGroups, "Run_Weapon") ?? findAnimation(model.animationGroups, "Run") ?? null;
    this.jump = findAnimation(model.animationGroups, "Roll") ?? null;

    for (const group of model.animationGroups) {
      group.stop();
      group.enableBlending = true;
      group.blendingSpeed = 0.08;
    }
    this.idle?.start(true, 1, this.idle.from, this.idle.to, false);
    this.current = "walk";
    this.play("idle");
    this.ready = true;
  }

  public get position(): Vector3 {
    return this.collider.position;
  }

  public syncVisual(dt: number, moving: boolean, running: boolean): void {
    this.root.position.copyFrom(this.collider.position);
    let delta = this.facing - this.displayFacing;
    while (delta > Math.PI) delta -= Math.PI * 2;
    while (delta < -Math.PI) delta += Math.PI * 2;
    this.displayFacing += delta * Math.min(1, dt * 10);
    this.root.rotation.y = this.displayFacing;

    if (!this.grounded) {
      this.play("jump");
    } else if (moving && running) {
      this.play("run");
    } else if (moving) {
      this.play("walk");
    } else {
      this.play("idle");
    }
  }

  public shadowCasters(): AbstractMesh[] {
    return this.meshes;
  }

  private play(next: "idle" | "walk" | "run" | "jump"): void {
    if (this.current === next) {
      return;
    }
    this.current = next;
    const selected =
      next === "run" ? this.run ?? this.walk : next === "walk" ? this.walk : next === "jump" ? this.jump ?? this.idle : this.idle;
    for (const group of [this.idle, this.walk, this.run, this.jump]) {
      if (!group) {
        continue;
      }
      if (group === selected) {
        if (!group.isPlaying) {
          group.start(true, next === "run" ? 1.15 : 1, group.from, group.to, false);
        }
        group.setWeightForAllAnimatables(1);
      } else {
        group.setWeightForAllAnimatables(0);
      }
    }
  }
}
