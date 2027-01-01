import { DynamicTexture, Scene, Texture } from "@babylonjs/core";

type DrawFn = (ctx: CanvasRenderingContext2D, size: number) => void;

function makeTexture(scene: Scene, name: string, size: number, draw: DrawFn, scale = 1): DynamicTexture {
  const texture = new DynamicTexture(name, { width: size, height: size }, scene, false);
  const ctx = texture.getContext() as unknown as CanvasRenderingContext2D;
  draw(ctx, size);
  texture.update();
  texture.wrapU = Texture.WRAP_ADDRESSMODE;
  texture.wrapV = Texture.WRAP_ADDRESSMODE;
  texture.uScale = scale;
  texture.vScale = scale;
  texture.anisotropicFilteringLevel = 4;
  return texture;
}

export function createTextures(scene: Scene) {
  return {
    grass: makeTexture(scene, "grassTex", 512, drawGrass, 18),
    path: makeTexture(scene, "pathTex", 512, drawPath, 8),
    stone: makeTexture(scene, "stoneTex", 512, drawStone, 3),
    wall: makeTexture(scene, "wallTex", 512, drawWall, 4),
    wood: makeTexture(scene, "woodTex", 512, drawWood, 2),
    roofBlue: makeTexture(scene, "roofBlueTex", 512, (ctx, size) => drawRoof(ctx, size, "#1f4ea8", "#14356f", "#4f86e0"), 3),
    roofRed: makeTexture(scene, "roofRedTex", 512, (ctx, size) => drawRoof(ctx, size, "#c44538", "#8d2c24", "#e07a68"), 3),
    roofGold: makeTexture(scene, "roofGoldTex", 512, (ctx, size) => drawRoof(ctx, size, "#d7a433", "#a67818", "#f0d27a"), 3),
    water: makeTexture(scene, "waterTex", 512, drawWater, 10),
    sky: makeTexture(scene, "skyTex", 512, drawSky, 1),
  };
}

function drawGrass(ctx: CanvasRenderingContext2D, size: number): void {
  ctx.fillStyle = "#5fbe45";
  ctx.fillRect(0, 0, size, size);
  for (let i = 0; i < 900; i += 1) {
    const x = Math.random() * size;
    const y = Math.random() * size;
    ctx.fillStyle = Math.random() > 0.5 ? "#4ea338" : "#78d45a";
    ctx.fillRect(x, y, 3 + Math.random() * 5, 2 + Math.random() * 4);
  }
  for (let i = 0; i < 180; i += 1) {
    ctx.strokeStyle = Math.random() > 0.5 ? "#3f8d2e" : "#8be06a";
    ctx.lineWidth = 1.2;
    const x = Math.random() * size;
    const y = Math.random() * size;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + 2, y - 7);
    ctx.stroke();
  }
}

function drawPath(ctx: CanvasRenderingContext2D, size: number): void {
  ctx.fillStyle = "#b8892f";
  ctx.fillRect(0, 0, size, size);
  const tile = 48;
  for (let y = 0; y < size; y += tile) {
    for (let x = 0; x < size; x += tile) {
      const ox = ((y / tile) % 2) * (tile / 2);
      ctx.fillStyle = ((x + y) / tile) % 2 === 0 ? "#e2c15a" : "#d4ad45";
      ctx.beginPath();
      ctx.moveTo(x + ox + 6, y + 8);
      ctx.lineTo(x + ox + tile - 8, y + 5);
      ctx.lineTo(x + ox + tile - 5, y + tile - 7);
      ctx.lineTo(x + ox + 8, y + tile - 5);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = "#9a7024";
      ctx.lineWidth = 2;
      ctx.stroke();
    }
  }
}

function drawStone(ctx: CanvasRenderingContext2D, size: number): void {
  paintBricks(ctx, size, "#cfc6b6", "#b7ad9c", "#8d8476", 64, 32);
}

function drawWall(ctx: CanvasRenderingContext2D, size: number): void {
  paintBricks(ctx, size, "#9b8bb8", "#8676a6", "#5f527c", 72, 36);
}

function paintBricks(
  ctx: CanvasRenderingContext2D,
  size: number,
  base: string,
  alt: string,
  mortar: string,
  brickW: number,
  brickH: number,
): void {
  ctx.fillStyle = mortar;
  ctx.fillRect(0, 0, size, size);
  for (let y = 0; y < size; y += brickH) {
    const offset = ((y / brickH) % 2) * (brickW / 2);
    for (let x = -brickW; x < size + brickW; x += brickW) {
      ctx.fillStyle = ((x + y) / brickW) % 2 === 0 ? base : alt;
      ctx.fillRect(x + offset + 2, y + 2, brickW - 4, brickH - 4);
      ctx.fillStyle = "rgba(255,255,255,0.12)";
      ctx.fillRect(x + offset + 4, y + 4, brickW - 10, 4);
    }
  }
}

function drawWood(ctx: CanvasRenderingContext2D, size: number): void {
  ctx.fillStyle = "#8a5428";
  ctx.fillRect(0, 0, size, size);
  for (let y = 0; y < size; y += 28) {
    ctx.fillStyle = y % 56 === 0 ? "#9a6230" : "#7a4a22";
    ctx.fillRect(0, y, size, 24);
    ctx.strokeStyle = "#5c3416";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(0, y + 24);
    ctx.lineTo(size, y + 24);
    ctx.stroke();
    for (let i = 0; i < 8; i += 1) {
      ctx.strokeStyle = "rgba(60,30,10,0.25)";
      ctx.beginPath();
      ctx.moveTo(Math.random() * size, y + 4);
      ctx.lineTo(Math.random() * size, y + 20);
      ctx.stroke();
    }
  }
}

function drawRoof(ctx: CanvasRenderingContext2D, size: number, base: string, dark: string, light: string): void {
  ctx.fillStyle = dark;
  ctx.fillRect(0, 0, size, size);
  const rowH = 28;
  const tileW = 36;
  for (let y = 0; y < size; y += rowH) {
    const offset = ((y / rowH) % 2) * (tileW / 2);
    for (let x = -tileW; x < size + tileW; x += tileW) {
      ctx.fillStyle = base;
      ctx.beginPath();
      ctx.moveTo(x + offset, y + rowH);
      ctx.lineTo(x + offset + tileW / 2, y);
      ctx.lineTo(x + offset + tileW, y + rowH);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = light;
      ctx.fillRect(x + offset + 8, y + 8, 8, 4);
    }
  }
}

function drawWater(ctx: CanvasRenderingContext2D, size: number): void {
  const gradient = ctx.createLinearGradient(0, 0, size, size);
  gradient.addColorStop(0, "#3d86c4");
  gradient.addColorStop(1, "#2a6aa8");
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, size, size);
  ctx.strokeStyle = "rgba(255,255,255,0.18)";
  ctx.lineWidth = 3;
  for (let i = 0; i < 18; i += 1) {
    ctx.beginPath();
    const y = (i / 18) * size;
    ctx.moveTo(0, y);
    for (let x = 0; x <= size; x += 16) {
      ctx.lineTo(x, y + Math.sin(x * 0.08 + i) * 6);
    }
    ctx.stroke();
  }
}

function drawSky(ctx: CanvasRenderingContext2D, size: number): void {
  const gradient = ctx.createLinearGradient(0, 0, 0, size);
  gradient.addColorStop(0, "#4ea0e0");
  gradient.addColorStop(0.55, "#8ec8f0");
  gradient.addColorStop(1, "#d7eefc");
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, size, size);
}
